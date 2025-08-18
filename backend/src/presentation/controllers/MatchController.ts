import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { User } from "../../domain/entities/User";
import { Room } from "../../domain/entities/Room";
import { UserAlreadyInRoomError, UserNotFoundError, UserIdRequiredError } from "../../domain/errors";

// トークンからユーザが取得できないため一時的に配置
import { SqliteUserRepository } from "../../infrastructure/database/repositories/SqliteUserRepository";

export class MatchController {
	constructor(
		private roomService: RoomService,
		private gameStartService: GameStartService,
		private userRepository: SqliteUserRepository
	) {}

	public async handleJoinRandomDuelMatch(
		req: FastifyRequest<{ Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		try {
            console.log("process of handling create custom duel room");
            this.validateRequest(req);

            console.log("Getting user from token:", req.body);
            const user = await this.getUserFromId(req.body.user_id);

            const room = await this.roomService.joinOrCreateDuelRandomMatch(user);

			return rep.status(200).send({
				message: "room join success.",
				roomId: room.room_id,
			});
		} catch (error) {
            this.handleError(error, rep);
		}
	}

	public async handleCreateCustomDuelRoom(
		req: FastifyRequest<{ Body: { user_id: string } }>,
		rep: FastifyReply
	) {
        try {
            console.log("process of handling create custom duel room");
            this.validateRequest(req);

            console.log("Getting user from token:", req.body);
            const user = await this.getUserFromId(req.body.user_id);

			const room: Room = await this.roomService.createCustomDuelRoom(user);

			return rep.status(201).send({
				message: "Custom duel room created successfully",
				roomId: room.room_id,
			});
		} catch (error) {
            this.handleError(error, rep);
		}
	}

	public async handleCreateMatchFromRoom(
		req: FastifyRequest<{ Params: { roomId: string } }>,
		rep: FastifyReply
	) {
		try {
			const roomId = Number(req.params.roomId);
			if (isNaN(roomId)) {
				return rep.status(400).send({
					error: "Bad Request",
					message: "Room ID must be a number",
				});
			}

			const newMatch = await this.gameStartService.createMatchFromRoom(roomId);
			if (!newMatch) {
				return rep.status(404).send({
					error: "Not Found",
					message: "Room not found or not ready for match creation",
				});
			}

			return rep.status(201).send({
				message: "Match created successfully",
				matchId: newMatch?.match_id,
				roomId: newMatch?.room_id,
			});
		} catch (error) {
			console.error("Error creating match from room:", error);
			return rep.status(500).send({ error: "Internal Server Error" });
		}
	}

    // このメソッドは認証部分を結合することで不要になる
    private validateRequest(req: FastifyRequest<{ Body: { user_id: string } }>): void {
		if (!req.body || req.body.user_id === undefined || req.body.user_id === null) {
            throw new UserIdRequiredError();
		}
    }

    // 同上ヘルパーメソッド
    private async getUserFromId(userId: string): Promise<User> {
		const user: User | null = await this.userRepository.findById(Number(userId));

		if (!user) {
			console.error("User not found for token:", userId);
			throw new UserNotFoundError(userId);
		}
		return user;
    }

    private handleError(error: any, rep: FastifyReply): FastifyReply {
        if (error instanceof UserIdRequiredError) {
            return rep.status(400).send({
                error: "Bad Request",
                message: "User ID is required",
            });
        } else if (error instanceof UserAlreadyInRoomError) {
            return rep.status(400).send({
                error: "Bad Request",
                message: "User is already in a room",
            });
        } else if (error instanceof UserNotFoundError) {
            return rep.status(404).send({
                error: "Not Found",
                message: "User not found",
            });
        }
        console.error("An unexpected error occurred:", error);
        return rep.status(500).send({
            error: "Internal Server Error",
            message: "Internal Server Error",
        });
    }
}
