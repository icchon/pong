import { FastifyRequest, FastifyReply } from "fastify";
import { FindOrCreateUser } from "../../application/usecases/user/FindOrCreateUser";
import { FindOrCreateUserDTO } from "../../application/usecases/user/dto/FindOrCreateUserFromOAuth.dto";

export class UserController {
    constructor(private findOreCreateUser: FindOrCreateUser) {}

    async handleFindOrCreateUser(req: FastifyRequest, rep: FastifyReply) {
        try {
            const dto: FindOrCreateUserDTO = req.body as FindOrCreateUserDTO;
            const user = await this.findOreCreateUser.execute(dto);
            return rep.status(200).send(user);
        } catch (error) {
            return rep.status(500).send({ error: "Internal Server Error" });
        }
    }
}




