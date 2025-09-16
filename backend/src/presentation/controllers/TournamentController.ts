import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { TournamentGameManager } from "../../application/services/game/TournamentGameManager";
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
		private tournamentGameManager: TournamentGameManager,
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

		// リクエストボディから参加者数を取得（デフォルトは4）
		const body = req.body as any;
		const maxParticipants = body?.maxParticipants || 4;

		// 有効な参加者数かチェック
		if (![4, 8].includes(maxParticipants)) {
			return this.errorHandler.handle(
				new Error("Invalid max_participants. Must be 4 or 8."),
				rep
			);
		}

		const userResult = await this.getUserFromId(userId.toString());
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}

		const roomResult = await this.roomService.createTournamentRoom(
			userResult.value,
			maxParticipants
		);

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

		// 参加者数チェックしてトーナメント自動開始
		await this.checkAndStartTournament(room);

		return rep.status(200).send({
			message: "Successfully joined tournament room.",
			roomMatchingId: room.room_matching_id,
		});
	}

	// 参加者数チェックしてトーナメント自動開始
	private async checkAndStartTournament(room: Room): Promise<void> {
		// トーナメントは手動開始のみ（自動開始は削除）
		console.log(
			`[TournamentController] User joined tournament room ${room.room_matching_id}. Participants: ${room.participants.length}/${room.max_participants}`
		);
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
