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

export class TournamentController {
	private readonly errorHandler: ControllerErrorHandler;

	constructor(
		private roomService: RoomService,
		private gameStartService: GameStartService,
		private userRepository: SqliteUserRepository
	) {
		this.errorHandler = new ControllerErrorHandler();
	}

	public async handleCreateTournamentRoom(req: FastifyRequest, rep: FastifyReply) {
		logger.info("process of handling create tournament room");

		// JWT認証は既にミドルウェアで処理済み

		// JWT認証からuser_idを取得（transcendence.md設計統一のため）
		const userId = (req as any).user?.userId;
		if (!userId) {
			return this.errorHandler.handle(new Error("User ID not found in JWT token"), rep);
		}

		const userResult = await this.getUserFromId(userId.toString());
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}

		const roomResult = await this.roomService.createTournamentRoom(userResult.value);

		if (roomResult.isErr()) {
			return this.errorHandler.handle(roomResult.error, rep);
		}

		const newRoom = roomResult.value;

		return rep.status(201).send({
			message: "Tournament room created successfully",
			roomMatchingId: newRoom.room_matching_id,
		});
	}

	public async handleJoinTournamentRoom(
		req: FastifyRequest<{ Params: { roomMatchingId: string } }>,
		rep: FastifyReply
	) {
		logger.info("process of handling join tournament room");

		// JWT認証は既にミドルウェアで処理済み

		// AuthTokenからユーザを取得
		// JWT認証からuser_idを取得（transcendence.md設計統一のため）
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
			"tournament",
			user
		);

		if (roomResult.isErr()) {
			return this.errorHandler.handle(roomResult.error, rep);
		}

		const room: Room = roomResult.value;

		return rep.status(200).send({
			message: "Successfully joined tournament room.",
			roomMatchingId: room.room_matching_id,
		});
	}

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
