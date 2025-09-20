import { Match } from "../../../domain/entities/Match";
import { GameService, PlayerInput } from "./GameService";

import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { GameSetting } from "../../../domain/game/GameSetting";
import { WsService } from "../../ws/WsService";
import { User } from "../../../domain/entities/User";

import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { Room } from "../../../domain/entities/Room";
import { RoomStatusData } from "@pong/shared/types/room";
import { StatsService } from "../../../domain/services/StatsService";
import logger from "../../../infrastructure/logging/logging";

export class GameManager {
	private activeGames: Map<number, GameService> = new Map();

	constructor(
		private readonly userRepository: IUserRepository,
		private readonly wsService: WsService,
		private readonly roomRepository: IRoomRepository,
		private readonly gameSettingsRepository: IGameSettingsRepository,
		private readonly statsService?: StatsService,
		private readonly matchRepository?: IMatchRepository
	) {}

	public async startNewGame(
		match: Match,
		gameSetting: GameSetting,
		customOnGameEnd?: (finishedMatch?: Match) => Promise<void>,
		tournamentBroadcaster?: (message: string) => void
	): Promise<void> {
		if (this.activeGames.has(match.room_id)) {
			logger.warn(
				`[GameManager] Game already active for room ${match.room_id}, returning early`
			);
			return;
		}
		// 試合の参加者情報を取得
		const players: (User | null)[] = await Promise.all(
			match.participant_ids.map((id) => this.userRepository.findById(id))
		);

		// nullが含まれていないかチェック（型ガード）
		const validPlayers = players.filter((p): p is User => p !== null);
		if (validPlayers.length !== match.participant_ids.length) {
			logger.error(
				`[GameManager] Invalid player count: expected ${match.participant_ids.length}, got ${validPlayers.length}`
			);
			return;
		}

		const onGameEndCallback =
			customOnGameEnd ||
			((finishedMatch?: Match) => this.onGameFinished(match.room_id, finishedMatch));

		const gameService = new GameService(
			match,
			validPlayers,
			gameSetting,
			this.wsService,
			onGameEndCallback,
			this.statsService,
			this.matchRepository,
			tournamentBroadcaster // コンストラクターで直接渡す
		);

		this.activeGames.set(match.room_id, gameService);
	}

	public endGame(roomId: number): void {
		const game = this.activeGames.get(roomId);
		if (game) {
			game.stopGame();
			this.activeGames.delete(roomId);
		}
	}

	public handlePlayerInput(roomId: number, input: PlayerInput): void {
		const game = this.activeGames.get(roomId);
		if (game) {
			game.handlePlayerInput(input);
		} else {
			logger.warn(`[GameManager] No active game found for room ${roomId}`);
			logger.debug(`[GameManager] Active games:`, Array.from(this.activeGames.keys()));
		}
	}

	public async handleSurrender(roomId: number, userId: number): Promise<void> {
		const game = this.activeGames.get(roomId);
		if (game) {
			await game.handleSurrender(userId);
		} else {
			logger.warn(`[GameManager] No active game found for surrender in room ${roomId}`);
			logger.debug(
				`[GameManager] Active games for surrender:`,
				Array.from(this.activeGames.keys())
			);
		}
	}

	public async handleDisconnect(roomId: number, userId: number): Promise<void> {
		const game = this.activeGames.get(roomId);
		if (game) {
			await game.handleDisconnect(userId);
		}
	}

	public getGameState(roomId: number) {
		const game = this.activeGames.get(roomId);
		return game ? game.getGameState() : null;
	}

	public hasActiveGame(roomId: number): boolean {
		return this.activeGames.has(roomId);
	}

	private async onGameFinished(roomId: number, finishedMatch?: Match): Promise<void> {
		this.endGame(roomId);
		const room = await this.roomRepository.findByRoomId(roomId);
		if (room) {
			// Reset room to waiting state (both random and custom rooms)
			room.status = "waiting";
			room.finished_at = null;
			await this.roomRepository.update(room);

			// Ready states are now managed at match level, no need to reset room participants

			// Broadcast updated room status
			const updatedRoom = await this.roomRepository.findByRoomId(room.room_id);
			if (updatedRoom) {
				// 実際のゲーム設定を取得
				const gameSettingsData = await this.gameSettingsRepository.findByRoomId(
					updatedRoom.room_id
				);
				if (!gameSettingsData) {
					throw new Error(`Game settings not found for room ${updatedRoom.room_id}`);
				}
				const ballSpeed = gameSettingsData.ball_speed;

				const roomStatusData: RoomStatusData = {
					players: updatedRoom.participants.map((p) => ({
						id: p.user_id.toString(),
						name: p.name,
						ready: false, // Ready states are managed at match level
					})),
					ownerId: updatedRoom.owner_id?.toString() ?? "",
					isRandom: updatedRoom.is_random,
					gameSettings: {
						ballSpeed: ballSpeed,
					},
				};
				const message = { type: "room.status", data: roomStatusData };
				const messageString = JSON.stringify(message);
				for (const participant of updatedRoom.participants) {
					this.wsService.sendMessageToUser(participant.user_id, messageString);
				}
			}
		}
	}
}
