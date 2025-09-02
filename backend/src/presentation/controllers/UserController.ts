import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { AppCredentialDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { IAuthService } from "../../application/services/IAuthService";
import { ControllerErrorHandler } from "./ControllerErrorHandler";
import { UserIdRequiredError } from "../../domain/errors";
import { Result, ok } from "neverthrow";

export class UserController {
    private readonly errorHandler: ControllerErrorHandler;

	constructor(
		private authService: IAuthService,
		private findOrCreateUser: FindOrCreateUser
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

    public async getUserStats(req: FastifyRequest, rep: FastifyReply) {
            const userId = Number(req.params.userId);
            const validationResult = this.validateUserId(userId, rep);
            if (validationResult.isErr()) {
                return this.errorHandler.handle(validationResult.error, rep);
            }

            const statsResult = await this.userService.getUserStats(userId);

            return rep.status(200).send(statsResult);
    }

    public async getUserMatchHistory(req: FastifyRequest, rep: FastifyReply) {
            const userId = Number(req.params.userId);
            const validationResult = this.validateUserId(userId, rep);
            if (validationResult.isErr()) {
                return this.errorHandler.handle(validationResult.error, rep);
            }

            const matchHistory = await this.userService.getUserMatchHistory(userId);

            return rep.status(200).send(matchHistory);
    }

    private validateUserId(userId: number | undefined, rep: FastifyReply): Result<void, Error> {
        if (!userId) {
            return this.errorHandler.handle(new UserIdRequiredError(), rep);
        }
        return ok(undefined);
    }
}
