import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { GetUserStats } from "../../application/usecases/user/GetUserStats";
import { GetUserMatchHistory } from "../../application/usecases/user/GetUserMatchHitory";
import { AppCredentialDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { IAuthService } from "../../application/services/IAuthService";
import { ControllerErrorHandler } from "./ControllerErrorHandler";
import { UserIdRequiredError } from "../../domain/errors";
import { Result, ok } from "neverthrow";

export class UserController {
    private readonly errorHandler: ControllerErrorHandler;

	constructor(
		private authService: IAuthService,
		private findOrCreateUser: FindOrCreateUser,
        private getUserStats: GetUserStats,
        private getUserMatchHistory: GetUserMatchHistory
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
			console.log("process of handling find or create user");
			const authOutput: AppCredentialDTO | null = await this.authService.authenticate(
				"google",
				token || ""
			);

			if (!authOutput) {
				console.error("Authentication failed");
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
				sameSite: "strict",
				path: "/",
				maxAge: 7 * 24 * 60 * 60,
			});
			// アクセストークンはレスポンスボディで返却
			return rep.status(200).send({
				user: newUser, //これ返す必要あるのか、餃子食べて立ち止まって考える
				accessToken: authOutput.accessToken,
			});
		} catch (error) {
			console.log(error);
			return rep.status(500).send({ error: "Internal Server Error" });
		}
	}

    public async handleGetUserStats(req: FastifyRequest, rep: FastifyReply) {
            const userId = Number(req.params.user_id);
            const gameType = String(req.params.game_type);

            const validationResult = this.validateUserId(userId, rep);
            if (validationResult.isErr()) {
                return this.errorHandler.handle(validationResult.error, rep);
            }

            const statsResult = await this.getUserStats.getUserStats(userId, gameType);

            if (statsResult.isErr()) {
                return this.errorHandler.handle(statsResult.error, rep);
            }

            return rep.status(200).send(statsResult.value);
    }

    public async handleGetUserMatchHistory(req: FastifyRequest, rep: FastifyReply) {
            const userId = Number(req.params.user_id);
            const gameType = String(req.params.game_type);
            const page = Number(req.query.page);
            const limit = Number(req.query.limit);

            const validationResult = this.validateUserId(userId, rep);
            if (validationResult.isErr()) {
                return this.errorHandler.handle(validationResult.error, rep);
            }

            const matchHistory = await this.getUserMatchHistory.getUserMatchHistory(userId, gameType, page, limit);

            return rep.status(200).send(matchHistory);
    }

    private validateUserId(userId: number | undefined, rep: FastifyReply): Result<void, Error> {
        if (!userId) {
            return this.errorHandler.handle(new UserIdRequiredError(), rep);
        }
        return ok(undefined);
    }
}
