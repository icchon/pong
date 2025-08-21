import { FastifyRequest, FastifyReply } from "fastify";
import { RoomService } from "../../application/services/game/RoomService";
import { GameStartService } from "../../application/services/game/GameStartService";
import { Room } from "../../domain/entities/Room";
import { User } from "../../domain/entities/User";
import { ok, err, Result } from "neverthrow";
import { UserNotFoundError, UserIdRequiredError } from "../../domain/errors";
import { ControllerErrorHandler } from "./ControllerErrorHandler";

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

	public async handleCreateTournamentRoom(
		req: FastifyRequest<{ Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		console.log("process of handling create tournament room");

		const validationResult = await this.validateRequest(req);
		if (validationResult.isErr()) {
			return this.errorHandler.handle(validationResult.error, rep);
		}

		// AuthTokenからユーザを取得
		const userResult = await this.getUserFromId(req.body.user_id);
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
			matchingId: newRoom.room_matching_id,
		});
	}

	public async handleJoinTournamentRoom(
		req: FastifyRequest<{ Params: { matchingId: string }; Body: { user_id: string } }>,
		rep: FastifyReply
	) {
		console.log("process of handling join tournament room");

		const validationResult = await this.validateRequest(req);
		if (validationResult.isErr()) {
			return this.errorHandler.handle(validationResult.error, rep);
		}

		// AuthTokenからユーザを取得
		const userResult = await this.getUserFromId(req.body.user_id);
		if (userResult.isErr()) {
			return this.errorHandler.handle(userResult.error, rep);
		}

		const user: User = userResult.value;

		const roomResult = await this.roomService.joinCustomRoomByMatchingId(
			Number(req.params.matchingId),
			"tournament",
			user
		);

		if (roomResult.isErr()) {
			return this.errorHandler.handle(roomResult.error, rep);
		}

		const room: Room = roomResult.value;

		return rep.status(200).send({
			message: "Successfully joined tournament room.",
			roomId: room.room_matching_id,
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
}
