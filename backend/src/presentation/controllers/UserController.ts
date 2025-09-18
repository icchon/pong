import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { UserStats } from "../../application/usecases/user/GetUserStats";
import { UserMatchHistory } from "../../application/usecases/user/GetUserMatchHitory";
import { AppCredentialDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { IAuthService } from "../../application/services/IAuthService";
import { ControllerErrorHandler } from "./ControllerErrorHandler";
import logger from "../../infrastructure/logging/logging";
import { UserIdRequiredError } from "../../domain/errors";
import { Result, ok, err } from "neverthrow";
import { IUserRepository } from "../../domain/repositories/IUserRepository";
import { UserData } from "@pong/shared/types/userData";
import { UpdateUserUseCase } from "../../application/usecases/user/UpdateUser";
import { GetUserUseCase } from "../../application/usecases/user/GetUser";
type JwtPayload = { userId: number }; //これどこかでまとめるかも

export class UserController {
	private readonly errorHandler: ControllerErrorHandler;

	constructor(
		private authService: IAuthService,
		private findOrCreateUser: FindOrCreateUser,
		private getUserStats: UserStats,
		private getUserMatchHistory: UserMatchHistory,
		private userRepository: IUserRepository,
		private updateUserUseCase: UpdateUserUseCase,
		private getUserUseCase: GetUserUseCase
	) {
		this.errorHandler = new ControllerErrorHandler();
	}

	async handleFindOrCreateUser(
		req: FastifyRequest<{ Body: { token: string } }>,
		rep: FastifyReply
	) {
		try {
			const { token } = req.body;
			// google以外入らないので、この部分をいつか拡張する
			logger.info("User authentication started", { provider: "google" });
			const authOutput: AppCredentialDTO | null = await this.authService.authenticate(
				"google",
				token || ""
			);

			if (!authOutput) {
				logger.error("Authentication failed", { provider: "google", hasToken: !!token });
				return rep.status(401).send({ error: "Unauthorized" });
			}

			const dto: FindOrCreateUserDTO = {
				identifier: authOutput.identifier,
				nickname: authOutput.displayName,
			};
			const newUser = await this.findOrCreateUser.execute(dto);
			// リフレッシュトークンをHttpOnly+Secure Cookieで返却
			rep.setCookie("refreshToken", authOutput.refreshToken, {
				httpOnly: true,
				secure: true,
				sameSite: "lax",
				path: "/",
				maxAge: 7 * 24 * 60 * 60,
			});
			// アクセストークンはレスポンスボディで返却
			return rep.status(200).send({
				user: newUser, //これ返す必要あるのか、餃子食べて立ち止まって考える
				accessToken: authOutput.accessToken,
			});
		} catch (error) {
			logger.error("User authentication error", {
				error: error instanceof Error ? error.message : error,
			});
			return rep.status(500).send({ error: "Internal Server Error" });
		}
	}

	public async handleGetUserStats(
		req: FastifyRequest<{ Params: { userId: string }; Querystring: { game_type: string } }>,
		rep: FastifyReply
	) {
		const userId = Number(req.params.userId);
		const gameType = String(req.query.game_type);

		// 引数チェック
		const validationResult = this.validateUserId(userId);
		if (validationResult.isErr()) {
			return this.errorHandler.handle(validationResult.error, rep);
		}

		// ステータスの取得
		const statsResult = await this.getUserStats.execute(userId, gameType);
		if (statsResult.isErr()) {
			return this.errorHandler.handle(statsResult.error, rep);
		}

		return rep.status(200).send(statsResult.value);
	}

	public async handleGetUserMatchHistory(
		req: FastifyRequest<{
			Params: { userId: string };
			Querystring: { game_type: string; page: string; limit: string };
		}>,
		rep: FastifyReply
	) {
		const userId = Number(req.params.userId);
		const gameType = String(req.query.game_type);
		const page = Number(req.query.page);
		const limit = Number(req.query.limit);

		// 引数チェック
		const validationResult = this.validateUserId(userId);
		if (validationResult.isErr()) {
			return this.errorHandler.handle(validationResult.error, rep);
		}

		// マッチ履歴の取得
		const matchHistory = await this.getUserMatchHistory.execute(userId, gameType, page, limit);
		if (matchHistory.isErr()) {
			return this.errorHandler.handle(matchHistory.error, rep);
		}

		logger.debug(
			`[UserController] Match history response:`,
			JSON.stringify(matchHistory.value, null, 2)
		);
		return rep.status(200).send(matchHistory.value);
	}

	public async handleGetCurrentUser(req: FastifyRequest, rep: FastifyReply) {
		try {
			// JWT認証で取得したユーザーIDを使用
			const userId = (req as any).user?.userId;
			if (!userId) {
				return rep.status(401).send({ error: "Unauthorized" });
			}

			const user = await this.userRepository.findById(userId);
			if (!user) {
				return rep.status(404).send({ error: "User not found" });
			}

			// sharedのUserData型でレスポンスを構築
			const userData: UserData = {
				user_id: user.user_id,
				name: user.name,
				created_at: user.created_at,
				updated_at: user.updated_at,
				identifier: user.identifier,
			};

			return rep.status(200).send(userData);
		} catch (error) {
			logger.error("Error in handleGetCurrentUser:", error);
			return rep.status(500).send({ error: "Internal Server Error" });
		}
	}

	private validateUserId(userId: number | undefined): Result<void, Error> {
		if (!userId) {
			return err(new UserIdRequiredError());
		}
		return ok(undefined);
	}

	public async handleChangeNickname(
		req: FastifyRequest<{ Body: { nickname: string } }>,
		rep: FastifyReply
	) {
		try {
			const user = req.user as JwtPayload | undefined;
			if (!user?.userId) {
				return rep.code(401).send({ error: "Unauthorized" });
			}

			const nickname = (req.body?.nickname ?? "").trim();
			// ここでバリデーションを入れる予定
			if (!nickname) {
				return rep.code(400).send({ error: "Nickname is required" });
			}
			if (nickname.length < 1 || nickname.length > 10) {
				return rep.code(400).send({ error: "Nickname must be 1-10 characters" });
			}
			if (!/^[a-zA-Z0-9_-]+$/.test(nickname)) {
				return rep.code(400).send({ error: "Nickname allows [a-zA-Z0-9_-] only" });
			}

			const updated = await this.updateUserUseCase.execute(user.userId, { name: nickname });
			if (!updated) {
				return rep.code(404).send({ error: "User not found" });
			}
			const savedname = await this.getUserUseCase.execute(user.userId);
			if (!savedname) {
				return rep.code(404).send({ error: "User not found" });
			}
			return rep.code(200).send({ ok: true, userId: user.userId, nickname: savedname.name });
		} catch (error) {
			console.error("Failed to change nickname", error);
			return rep.code(500).send({ error: "Internal Server Error" });
		}
	}
}
