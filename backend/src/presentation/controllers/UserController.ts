import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { AuthServiceOutputDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { IAuthService } from "../../application/services/IAuthService";
// import { UserRepository } from "../../domain/repositories/UserRepository";

export class UserController {

    constructor(
        private authService: IAuthService,
        private findOrCreateUser: FindOrCreateUser
    ) {
        // this.findOrCreateUser = new FindOrCreateUser(userRepository);
    }

    async handleFindOrCreateUser(req: FastifyRequest<{ Body: { token: string } }>, rep: FastifyReply) {
        try {
            const { token } = req.body;
            // google以外入らないので、この部分をいつか拡張する
            console.log("process of handling find or create user");
            const authOutput: AuthServiceOutputDTO | null = await this.authService.authenticate("google", token || "");

            if (!authOutput) {
                console.error("Authentication failed");
                return rep.status(401).send({ error: "Unauthorized" });
            }

            const dto: FindOrCreateUserDTO = {
                identifier: authOutput.identifier,
                nickname: authOutput.displayName,
            };
            const newUser = await this.findOrCreateUser.execute(dto);
            return rep.status(200).send(newUser);
        } catch (error) {
            console.log(error);
            return rep.status(500).send({ error: "Internal Server Error" });
        }
    }
}
