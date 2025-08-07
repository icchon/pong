import { FastifyRequest, FastifyReply } from "fastify";
import { MatchmakingService } from "../../application/services/game/MatchmakingService";
import { User } from "../../domain/entities/User";

// トークンからユーザが取得できないため一時的に配置
import { SqliteUserRepository } from "../../infrastructure/database/repositories/SqliteUserRepository";

export class MatchController {
    constructor(
        private matchmakingService: MatchmakingService,
        private userRepository: SqliteUserRepository
    ) {}

    async handleJoinRandomDuelMatch(req: FastifyRequest<{ Body: { user_id: string } }>, rep: FastifyReply) {
        try {
            if (req.body.user_id === undefined || req.body.user_id === null) {
                return rep.status(400).send({ error: "User ID is required" });
            }
            console.log("process of handling join random duel match");
            // トークンからユーザーを取得する処理が必要
            // ここでは仮にクライアントから送られたbodyのuser_idをもとにGetUserUseCaseを使ってトークンからユーザーを取得する
            console.log("Getting user from token:", req.body);
            const user: User | null = this.userRepository.findById(Number(req.body.user_id));
            // ここまで仮

            if (!user) {
                console.error("User not found for token:", req.body.user_id);
                return rep.status(401).send({ error: "Authorization not found" });
            }

            const room = await this.matchmakingService.joinOrCreateDuelRandomMatch(user);

            if (!room) {
                console.error("Failed to join or create duel random match for user:", user);
                return rep.status(500).send({ error: "Failed to join or create match" });
            }

            return rep.status(200).send("room join success. room_id: " + room.room_id);

        } catch (error) {
            console.log(error);
            return rep.status(500).send({ error: "Internal Server Error" });
        }
    }
}




