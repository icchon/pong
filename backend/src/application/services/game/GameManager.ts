import { Match } from "../../../domain/entities/Match";
import { GameService, PlayerInput } from "./GameService";

import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { GameSetting } from "../../../domain/game/GameSetting";
import { WsService } from "../../ws/wsService";
import { User } from "../../../domain/entities/User";

import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { Room } from "../../../domain/entities/Room";
import { RoomStatusData } from "@pong/shared/types/room";
import { StatsService } from "../../../domain/services/StatsService";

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

	public async startNewGame(match: Match, gameSetting: GameSetting): Promise<void> {
		if (this.activeGames.has(match.room_id)) {
			return;
		}

		// 試合の参加者情報を取得
		const players: (User | null)[] = await Promise.all(
			match.participant_ids.map((id) => this.userRepository.findById(id))
		);

		// nullが含まれていないかチェック（型ガード）
		const validPlayers = players.filter((p): p is User => p !== null);
		if (validPlayers.length !== match.participant_ids.length) {
			return;
		}

		const gameService = new GameService(
			match, 
			validPlayers, 
			gameSetting, 
			this.wsService, 
			() => this.onGameFinished(match.room_id),
			this.statsService,
			this.matchRepository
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
		}
	}

	public async handleSurrender(roomId: number, userId: number): Promise<void> {
		const game = this.activeGames.get(roomId);
		if (game) {
			await game.handleSurrender(userId);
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

	private async onGameFinished(roomId: number): Promise<void> {
		this.endGame(roomId);
		const room = await this.roomRepository.findByRoomId(roomId);
		if (room) {
			// Reset room to waiting state (both random and custom rooms)
			room.status = "waiting";
			room.finished_at = null;
			await this.roomRepository.update(room);

			// Reset participants to not ready
			for (const participant of room.participants) {
				await this.roomRepository.updateParticipantReadyStatus(
					room.room_id,
					participant.user_id,
					false
				);
			}

			// Broadcast updated room status
			const updatedRoom = await this.roomRepository.findByRoomId(room.room_id);
			if (updatedRoom) {
				// 実際のゲーム設定を取得
				const gameSettingsData = await this.gameSettingsRepository.findByRoomId(
					updatedRoom.room_id
				);
				const ballSpeed = gameSettingsData?.ball_speed || 10; // デフォルト値として10を使用

				const roomStatusData: RoomStatusData = {
					players: updatedRoom.participants.map((p) => ({
						id: p.user_id.toString(),
						name: p.name,
						ready: p.is_ready || false,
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
