import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { AppCredentialDTO, AuthServiceOutputDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { AuthService } from "../../application/services/AuthService";

export class UserController {
    constructor(
        private authService: AuthService,
        private findOrCreateUser: FindOrCreateUser
    ) {}

    async handleFindOrCreateUser(req: FastifyRequest<{ Body: { token: string } }>, rep: FastifyReply) {
        try {
            const { token } = req.body;
            // google以外入らないので、この部分をいつか拡張する
            console.log("process of handling find or create user");
            const authOutput: AppCredentialDTO = await this.authService.authenticate("google", token || "");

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
}




