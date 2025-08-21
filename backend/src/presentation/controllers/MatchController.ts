import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { Room } from "../../domain/entities/Room";
import { User } from "../../domain/entities/User";
import { ok, err, Result } from "neverthrow";
import {
	UserAlreadyInRoomError,
	UserNotFoundError,
	UserIdRequiredError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomNotReadyError,
	RoomFullError,
} from "../../domain/errors";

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
		console.log("process of handling join random duel match");

        const validationResult = await this.validateRequest(req);
        if (validationResult.isErr()) {
            return this.handleError(validationResult.error, rep);
        }

		console.log("Getting user from token:", req.body);
		const userResult = await this.getUserFromId(req.body.user_id);
		if (userResult.isErr()) {
			return this.handleError(userResult.error, rep);
		}
		const user = userResult.value;

		const room = await this.roomService.joinOrCreateDuelRandomMatch(user);

		if (room.isErr()) {
			const error = room.error;
			console.error(`Error joining or creating random duel match: ${error.message}`);
			if (error instanceof UserAlreadyInRoomError) {
				return rep.status(400).send({
					error: "Bad Request",
					message: error.message,
				});
			}
			return rep.status(500).send({
				error: "Internal Server Error",
			});
		}

		const newRoom: Room = room.value;
		return rep.status(200).send({
			message: "room join success.",
			roomId: newRoom.room_matching_id,
		});
    }

	public async handleCreateCustomDuelRoom(
		req: FastifyRequest<{ Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		console.log("process of handling create custom duel room");

		const validationResult = await this.validateRequest(req);
		if (validationResult.isErr()) {
			return this.handleError(validationResult.error, rep);
		}

		const userResult = await this.getUserFromId(req.body.user_id);
		if (userResult.isErr()) {
			return this.handleError(userResult.error, rep);
		}

		const roomResult = await this.roomService.createCustomDuelRoom(userResult.value);

		if (roomResult.isErr()) {
			const error = roomResult.error;
			console.error(`Error creating custom duel room: ${error.message}`);

			if (error instanceof UserAlreadyInRoomError) {
				return rep.status(400).send({
					error: "Bad Request",
					message: error.message,
				});
			}

			return rep.status(500).send({
				error: "Internal Server Error",
			});
		}

		const newRoom = roomResult.value;

		return rep.status(201).send({
			message: "Custom duel room created successfully",
			matchingId: newRoom.room_matching_id,
		});
	}

	public async handleJoinCustomDuelRoom(
		req: FastifyRequest<{ Params: { matchingId: string }; Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		console.log("process of handling join custom duel room");

		const validationResult = await this.validateRequest(req);
		if (validationResult.isErr()) {
			console.error("Validation failed:", validationResult.error);
			return this.handleError(validationResult.error, rep);
		}

		const userResult = await this.getUserFromId(req.body.user_id);
		if (userResult.isErr()) {
			console.error("User not found:", userResult.error);
			return this.handleError(userResult.error, rep);
		}
		const user: User = userResult.value;

		const roomResult = await this.roomService.joinCustomRoomByMatchingId(
			Number(req.params.matchingId),
			"duel",
			user
		);

		if (roomResult.isErr()) {
			const error = roomResult.error;
			console.error(`Error joining custom duel room: ${error.message}`);

			if (error instanceof RoomNotFoundError) {
				return rep.status(404).send({
					error: "Not Found",
					message: error.message,
				});
			}
			if (
				error instanceof UserAlreadyInRoomError ||
				error instanceof RoomNotReadyError ||
				error instanceof RoomInvalidStateError ||
				error instanceof RoomFullError
			) {
				return rep.status(400).send({
					error: "Bad Request",
					message: error.message,
				});
			}

			return rep.status(500).send({
				error: "Internal Server Error",
			});
		}

		const room: Room = roomResult.value;
		return rep.status(200).send({
			message: "Successfully joined custom duel room.",
			roomId: room.room_matching_id,
		});
	}

	public async handleCreateMatchFromRoom(
		req: FastifyRequest<{ Params: { roomId: string } }>,
		rep: FastifyReply
	) {
		const roomId = Number(req.params.roomId);
		if (isNaN(roomId)) {
			return rep.status(400).send({
				error: "Bad Request",
				message: "Room ID must be a number",
			});
		}

		const result = await this.gameStartService.createMatchFromRoom(roomId);

		if (result.isErr()) {
			const error = result.error;
			console.error(`Error creating match from room: ${error.message}`);

			if (error instanceof RoomNotFoundError) {
				return rep.status(404).send({
					error: "Not Found",
					message: error.message,
				});
			}
			if (error instanceof RoomInvalidStateError || error instanceof RoomNotReadyError) {
				return rep.status(400).send({
					error: "Bad Request",
					message: error.message,
				});
			}

			return rep.status(500).send({
				error: "Internal Server Error",
			});
		}

		const newMatch = result.value;

		return rep.status(201).send({
			message: "Match created successfully",
			matchId: newMatch.match_id,
		});
	}


	// このメソッドは認証部分を結合することで不要になる
	private async validateRequest(
		req: FastifyRequest<{ Body: { user_id: string } }>
	): Promise<Result<undefined, UserIdRequiredError>> {
		if (!req.body || req.body.user_id === undefined || req.body.user_id === null) {
			return err(new UserIdRequiredError());
		}
		return ok(undefined);
	}

	// 同上ヘルパーメソッド
	private async getUserFromId(userId: string): Promise<Result<User, UserNotFoundError>> {
		const user: User | null = await this.userRepository.findById(Number(userId));

		if (!user) {
			console.error("User not found for token:", userId);
			return err(new UserNotFoundError(userId));
		}
		return ok(user);
	}

	private handleError(error: any, rep: FastifyReply): FastifyReply {
		if (error instanceof UserIdRequiredError) {
			return rep.status(400).send({
				error: "Bad Request",
				message: "User ID is required",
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
