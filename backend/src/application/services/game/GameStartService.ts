import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUnitOfWork } from "../../IUnitOfWork";
import { ok, err, Result } from "neverthrow";
import {
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomNotReadyError,
} from "../../../domain/errors/room.errors";
import { GameManager } from "./GameManager";
import { GameSetting } from "../../../domain/game/GameSetting";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import logger from "../../../infrastructure/logging/logging";

export class GameStartService {
	constructor(
		private readonly uow: IUnitOfWork,
		private readonly roomRepository: IRoomRepository,
		private readonly matchRepository: IMatchRepository,
		private readonly gameManager: GameManager,
		private readonly gameSettingsRepository: IGameSettingsRepository
	) {}

	public async createMatchFromRoom(
		roomId: number
	): Promise<
		Result<Match, RoomNotFoundError | RoomInvalidStateError | RoomNotReadyError | Error>
	> {
		const room: Room | null = await this.roomRepository.findByRoomId(roomId);

		if (!room) {
			logger.error(`Room with ID ${roomId} not found.`);
			return err(new RoomNotFoundError());
		}

		if (room.status !== "waiting") {
			logger.error(`Room with ID ${roomId} is already started or finished.`);
			return err(new RoomInvalidStateError());
		}

		if (room.participants.length !== room.max_participants) {
			logger.error(
				`Room with ID ${roomId} does not have the required number of participants.`
			);
			return err(new RoomNotReadyError());
		}

		this.uow.begin();
		try {
			const participantIds = room.participants.map((user: User) => user.user_id);

			const match = await this.matchRepository.create(roomId, [
				participantIds[0],
				participantIds[1],
			]);
			logger.error(`Match created successfully from room ${roomId}:`, match);

			room.gameStart();
			await this.roomRepository.update(room);

			this.uow.commit();

			// ゲームループを開始する
			// ゲーム設定をDBから取得
			const gameSettingsData = await this.gameSettingsRepository.findByRoomId(roomId);
			if (!gameSettingsData) {
				throw new Error(`Game settings not found for room ${roomId}`);
			}
			const gameSetting = new GameSetting(roomId, gameSettingsData.ball_speed);
			this.gameManager.startNewGame(match, gameSetting);

			return ok(match);
		} catch (error: any) {
			this.uow.rollback();
			logger.error(`Error creating match from room ${roomId}: ${error.message}`);
			return err(new Error(`Error creating match from room ${roomId}: ${error.message}`));
		}
	}
}
