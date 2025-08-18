import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { User } from "../../domain/entities/User";
import { Room } from "../../domain/entities/Room";
import { UserAlreadyInRoomError } from "../../domain/errors/room.errors";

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
			if (!req.body || req.body.user_id === undefined || req.body.user_id === null) {
				return rep.status(400).send({
					error: "Bad Request",
					message: "User ID is required",
				});
			}
			console.log("process of handling join random duel match");
			// トークンからユーザーを取得する処理が必要
			// ここでは仮にクライアントから送られたbodyのuser_idをもとにGetUserUseCaseを使ってトークンからユーザーを取得する
			console.log("Getting user from token:", req.body);
			const user: User | null = await this.userRepository.findById(Number(req.body.user_id));
			// ここまで仮

			if (!user) {
				console.error("User not found for token:", req.body.user_id);
				return rep.status(401).send({
					error: "Unauthorized",
					message: "Authorization not found",
				});
			}

			const room = await this.roomService.joinOrCreateDuelRandomMatch(user);

			if (!room) {
				console.error("User already in a room, user:", user);
				return rep.status(400).send({
					error: "Bad Request",
					message: "User already in a room",
				});
			}

			return rep.status(200).send({
				message: "room join success.",
				roomId: room.room_id,
			});
		} catch (error) {
			console.log(error);
			return rep.status(500).send({
				error: "Internal Server Error",
				message: "Internal Server Error",
			});
		}
	}

	public async handleCreateCustomDuelRoom(
		req: FastifyRequest<{ Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		console.log("process of handling create custom duel room");
		if (!req.body || req.body.user_id === undefined || req.body.user_id === null) {
			return rep.status(400).send({
				error: "Bad Request",
				message: "User ID is required",
			});
		}

		// トークンからユーザーを取得する処理が必要
		// ここでは仮にクライアントから送られたbodyのuser_idをもとにGetUserUseCaseを使ってトークンからユーザーを取得する
		console.log("Getting user from token:", req.body);
		const user: User | null = await this.userRepository.findById(Number(req.body.user_id));

		if (!user) {
			console.error("User not found for token:", req.body.user_id);
			return rep.status(401).send({
				error: "Unauthorized",
				message: "Authorization not found",
			});
		}
		// ここまで仮

		try {
			const room: Room = await this.roomService.createCustomDuelRoom(user);
			return rep.status(201).send({
				message: "Custom duel room created successfully",
				roomId: room.room_id,
			});
		} catch (error) {
			console.error("Error creating custom duel room:", error);
			if (error instanceof UserAlreadyInRoomError) {
				return rep.status(400).send({
					error: "Bad Request",
					message: "User is already in a room",
				});
			}
			return rep.status(500).send({
				error: "Internal Server Error",
				message: "Internal Server Error",
			});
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
}
