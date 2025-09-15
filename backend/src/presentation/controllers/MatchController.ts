import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { Room } from "../../domain/entities/Room";
import { User } from "../../domain/entities/User";
import { ok, err, Result } from "neverthrow";
import { UserNotFoundError, UserIdRequiredError } from "../../domain/errors";
import { ControllerErrorHandler } from "./ControllerErrorHandler";
import logger from "../../infrastructure/logging/logging";

// トークンからユーザが取得できないため一時的に配置
import { SqliteUserRepository } from "../../infrastructure/database/repositories/SqliteUserRepository";

export class MatchController {
	private readonly errorHandler: ControllerErrorHandler;

	constructor(
		private roomService: RoomService,
		private gameStartService: GameStartService,
		private userRepository: SqliteUserRepository
	) {
		this.errorHandler = new ControllerErrorHandler();
	}

	public async handleJoinRandomDuelMatch(req: FastifyRequest, rep: FastifyReply) {
		logger.info("process of handling join random duel match");

		// JWT認証は既にミドルウェアで処理済み

		// JWT認証からuser_idを取得（transcendence.md設計通り）
		const userId = (req as any).user?.userId;
		if (!userId) {
			return this.errorHandler.handle(new Error("User ID not found in JWT token"), rep);
		}

		logger.debug("Getting user from token:", { user_id: userId });
		const userResult = await this.getUserFromId(userId.toString());
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}
		const user = userResult.value;

		const room = await this.roomService.joinOrCreateDuelRandomMatch(user);

		if (room.isErr()) {
			return this.errorHandler.handle(room.error, rep);
		}

		const newRoom: Room = room.value;
		return rep.status(200).send({
			message: "room join success.",
			roomMatchingId: newRoom.room_matching_id,
		});
	}

	public async handleCreateCustomDuelRoom(req: FastifyRequest, rep: FastifyReply) {
		logger.info("process of handling create custom duel room");

		// JWT認証は既にミドルウェアで処理済み

		// JWT認証からuser_idを取得（transcendence.md設計通り）
		const userId = (req as any).user?.userId;
		if (!userId) {
			return this.errorHandler.handle(new Error("User ID not found in JWT token"), rep);
		}

		const userResult = await this.getUserFromId(userId.toString());
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}

		const roomResult = await this.roomService.createCustomDuelRoom(userResult.value);

		if (roomResult.isErr()) {
			return this.errorHandler.handle(roomResult.error, rep);
		}

		const newRoom = roomResult.value;

		return rep.status(201).send({
			message: "Custom duel room created successfully",
			roomMatchingId: newRoom.room_matching_id,
		});
	}

	public async handleJoinCustomDuelRoom(
		req: FastifyRequest<{ Params: { roomMatchingId: string } }>,
		rep: FastifyReply
	) {
		logger.info("process of handling join custom duel room");

		// JWT認証は既にミドルウェアで処理済み

		// JWT認証からuser_idを取得（transcendence.md設計通り）
		const userId = (req as any).user?.userId;
		if (!userId) {
			return this.errorHandler.handle(new Error("User ID not found in JWT token"), rep);
		}

		const userResult = await this.getUserFromId(userId.toString());
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}
		const user: User = userResult.value;

		const roomResult = await this.roomService.joinCustomRoomByMatchingId(
			Number(req.params.roomMatchingId),
			"duel",
			user
		);

		if (roomResult.isErr()) {
			return this.errorHandler.handle(roomResult.error, rep);
		}

		const room: Room = roomResult.value;
		return rep.status(200).send({
			message: "Successfully joined custom duel room.",
			roomMatchingId: room.room_matching_id,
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
			return this.errorHandler.handle(result.error, rep);
		}

		const newMatch = result.value;

		return rep.status(201).send({
			message: "Match created successfully",
			matchId: newMatch.match_id,
		});
	}

	// このメソッドは認証部分を結合することで不要になる

	// 同上ヘルパーメソッド
	private async getUserFromId(userId: string): Promise<Result<User, UserNotFoundError>> {
		const user: User | null = await this.userRepository.findById(Number(userId));

		if (!user) {
			logger.error("User not found for token:", userId);
			return err(new UserNotFoundError(userId));
		}
		return ok(user);
	}
}
