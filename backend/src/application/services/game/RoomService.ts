import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { JoinRoom } from "../../usecases/user/JoinRoom";
import { IUnitOfWork } from "../../IUnitOfWork";
import { ok, err, Result } from "neverthrow";
import {
	UserAlreadyInRoomError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomFullError,
} from "../../../domain/errors";
import { WsService } from "../../ws/WsService";
import type { RoomStatusData, GameSettingsData } from "@pong/shared/types/room";
import { GameManager } from "./GameManager";
import { Match } from "../../../domain/entities/Match";
import { GameSetting } from "../../../domain/game/GameSetting";
import type { TournamentGameManager } from "./TournamentGameManager";

export class RoomService {
	private joinRoom: JoinRoom;
	private tournamentGameManager?: TournamentGameManager;

	constructor(
		private uow: IUnitOfWork,
		private roomRepository: IRoomRepository,
		private gameSettingsRepository: IGameSettingsRepository,
		private wsService: WsService,
		private gameManager: GameManager,
		private matchRepository: IMatchRepository
	) {
		this.joinRoom = new JoinRoom(this.roomRepository);
	}

	// TournamentGameManagerの設定（循環依存を避けるための後付け）
	public setTournamentGameManager(tournamentGameManager: TournamentGameManager): void {
		this.tournamentGameManager = tournamentGameManager;
	}

	// GameHandlerから使用するためのpublicメソッド
	public async findRoomByMatchingId(matchingId: number, gameType: string): Promise<Room | null> {
		return await this.roomRepository.findByMatchingId(matchingId, gameType);
	}

	// WebSocket再接続時の安全な再参加メソッド
	public async rejoinRoomSafely(roomId: number, user: any): Promise<boolean> {
		try {
			const success = await this.joinRoom.execute(roomId, user);
			if (success) {
				// 再参加成功時に必ずルーム状態をブロードキャスト
				const updatedRoom = await this.roomRepository.findByRoomId(roomId);
				if (updatedRoom) {
					console.log(
						`[RoomService] Broadcasting room status after successful rejoin for user ${user.user_id}`
					);
					this.broadcastRoomStatusOnChange(updatedRoom);
				}
			}
			return success;
		} catch (error) {
			console.error(
				`[RoomService] Error during safe rejoin for user ${user.user_id} to room ${roomId}:`,
				error
			);
			return false;
		}
	}

	public async updateRoomStatus(
		roomId: number,
		status: "waiting" | "in_progress" | "finished"
	): Promise<void> {
		const room = await this.roomRepository.findByRoomId(roomId);
		if (room) {
			room.status = status;
			await this.roomRepository.update(room);

			// 状態変更を全プレイヤーに通知
			if (room.participants.length > 0) {
				await this.broadcastRoomStatus(room);
			}
		}
	}

	public async broadcastRoomStatus(room: Room): Promise<void> {
		// ゲーム設定を取得（デフォルト値を使用）
		const gameSettings = await this.gameSettingsRepository.findByRoomId(room.room_id);
		const defaultSettings = new GameSetting(room.room_id);

		// Ready状態の取得：両方のゲームタイプでmatch_participants.is_readyを使用
		const participantReadyStates: { [userId: string]: boolean } = {};

		// Duel/Tournament共に、match_participantsから ready 状態を取得
		const matches = await this.matchRepository.findByRoomId(room.room_id);

		const activeMatch = matches.find(
			(m) => m.status === "waiting" || m.status === "in_progress"
		);

		if (activeMatch) {
			// アクティブなマッチのready状態を取得
			const readyStatesMap = await this.matchRepository.getMatchParticipantReadyStates(
				activeMatch.match_id
			);

			// ルーム参加者のready状態を設定
			for (const participant of room.participants) {
				participantReadyStates[participant.user_id.toString()] =
					readyStatesMap.get(participant.user_id) || false;
			}
		} else {
			// アクティブなマッチが存在しない場合はfalse
			for (const participant of room.participants) {
				participantReadyStates[participant.user_id.toString()] = false;
			}
		}

		const roomStatusData: RoomStatusData = {
			players: room.participants.map((participant) => ({
				id: participant.user_id.toString(),
				name: participant.name,
				ready: participantReadyStates[participant.user_id.toString()],
			})),
			ownerId: room.owner_id?.toString() ?? "",
			isRandom: room.is_random,
			gameSettings: {
				ballSpeed: gameSettings?.ball_speed ?? defaultSettings.ball_speed,
			},
		};

		const message = {
			type: "room.status",
			data: roomStatusData,
		};

		// Send to room participants only
		const messageString = JSON.stringify(message);
		for (const participant of room.participants) {
			this.wsService.sendMessageToUser(participant.user_id, messageString);
		}
	}

	// Single broadcast only on actual room state changes
	public async broadcastRoomStatusOnChange(room: Room): Promise<void> {
		await this.broadcastRoomStatus(room);
	}

	// ゲーム設定を更新する（オーナーのみ、ランダムマッチでは不可）
	public async updateGameSettings(
		roomMatchingId: number,
		userId: number,
		settingsUpdate: GameSettingsData
	): Promise<Result<boolean, RoomNotFoundError | RoomInvalidStateError>> {
		try {
			// ルームを取得
			const room = await this.roomRepository.findByMatchingId(roomMatchingId, "duel");
			if (!room) {
				return err(new RoomNotFoundError("Room not found"));
			}

			// ランダムマッチでは設定変更不可
			if (room.is_random) {
				return err(new RoomInvalidStateError("Cannot change settings in random matches"));
			}

			// オーナーのみ設定変更可能
			if (room.owner_id !== userId) {
				return err(new RoomInvalidStateError("Only room owner can change game settings"));
			}

			// ゲーム中は設定変更不可
			if (room.status === "in_progress") {
				return err(new RoomInvalidStateError("Cannot change settings during game"));
			}

			// ゲーム設定を更新（存在しない場合は作成）
			console.log(
				`[RoomService] Updating game settings for room ${room.room_id}: ballSpeed=${settingsUpdate.ballSpeed}`
			);

			// まず既存の設定を確認
			const existingSettings = await this.gameSettingsRepository.findByRoomId(room.room_id);
			let updateResult: boolean;

			if (existingSettings) {
				// 既存の設定を更新
				updateResult = await this.gameSettingsRepository.update(room.room_id, {
					ball_speed: settingsUpdate.ballSpeed,
				});
			} else {
				// 設定が存在しない場合は新規作成
				console.log(
					`[RoomService] No existing settings found for room ${room.room_id}, creating new settings`
				);
				updateResult = await this.gameSettingsRepository.create(room.room_id, {
					ball_speed: settingsUpdate.ballSpeed,
				});
			}

			if (updateResult) {
				// 更新後の設定を確認
				const updatedSettings = await this.gameSettingsRepository.findByRoomId(
					room.room_id
				);
				console.log(
					`[RoomService] Settings saved to DB: ${JSON.stringify(updatedSettings)}`
				);

				// 設定変更をルーム参加者に通知
				await this.broadcastRoomStatus(room);
				console.log(
					`[RoomService] Game settings updated for room ${room.room_id} by user ${userId}`
				);
				return ok(true);
			} else {
				console.error(
					`[RoomService] Failed to update game settings for room ${room.room_id}`
				);
				return err(new RoomInvalidStateError("Failed to update game settings"));
			}
		} catch (error) {
			console.error(`[RoomService] Error updating game settings:`, error);
			return err(new RoomInvalidStateError("Internal error while updating game settings"));
		}
	}

	public async joinOrCreateDuelRandomMatch(
		user: User
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		// Check if user is in any active room (database check)
		const existingRoom = await this.roomRepository.findActiveRoomByUserId(user.user_id);
		if (existingRoom) {
			// If WebSocket is not connected, remove user from the stale room
			if (!this.wsService.isUserConnected(user.user_id)) {
				await this.removePlayerFromRoom(existingRoom.room_id, user.user_id);
			} else {
				return err(new UserAlreadyInRoomError());
			}
		}

		try {
			const room: Room | null = await this.roomRepository.findDuelRandomRoom();
			if (room) {
				await this.joinRoom.execute(room.room_id, user);

				// Get updated room with participants
				const updatedRoom = await this.roomRepository.findByRoomId(room.room_id);
				if (updatedRoom) {
					// Broadcast room.status to all clients
					this.broadcastRoomStatusOnChange(updatedRoom);
					return ok(updatedRoom);
				}

				return ok(room);
			}

			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, true, user.user_id);

			await this.joinRoom.execute(newRoom.room_id, user);

			// ランダムマッチもゲーム設定のデフォルト値を作成（既存の場合は無視）
			const settingsCreated = await this.gameSettingsRepository.create(newRoom.room_id, {
				ball_speed: 10,
			});
			if (settingsCreated) {
				console.log(
					`[RoomService] Created default game settings for random room ${newRoom.room_id}`
				);
			} else {
				console.log(
					`[RoomService] Game settings already exist for random room ${newRoom.room_id}`
				);
			}

			this.uow.commit();

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(newRoom.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients
				this.broadcastRoomStatusOnChange(updatedRoom);
			}

			return ok(newRoom);
		} catch (error) {
			this.uow.rollback();
			return err(Error("Failed to join or create random duel match"));
		}
	}

	public async createCustomDuelRoom(
		user: User
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		if (this.wsService.isUserConnected(user.user_id)) {
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, false, user.user_id);

			await this.joinRoom.execute(newRoom.room_id, user);

			// ゲーム設定のデフォルト値を作成（既存の場合は無視）
			const settingsCreated = await this.gameSettingsRepository.create(newRoom.room_id, {
				ball_speed: 10,
			});
			if (settingsCreated) {
				console.log(
					`[RoomService] Created default game settings for room ${newRoom.room_id}`
				);
			} else {
				console.log(
					`[RoomService] Game settings already exist for room ${newRoom.room_id}`
				);
			}

			this.uow.commit();

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(newRoom.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients
				this.broadcastRoomStatusOnChange(updatedRoom);
			}

			return ok(newRoom);
		} catch (error) {
			this.uow.rollback();
			return err(Error("Failed to create custom duel room"));
		}
	}

	public async joinCustomRoomByMatchingId(
		matchingId: number,
		gameType: string,
		user: User
	): Promise<
		Result<
			Room,
			RoomNotFoundError | RoomInvalidStateError | UserAlreadyInRoomError | RoomFullError
		>
	> {
		try {
			if (this.wsService.isUserConnected(user.user_id)) {
				return err(new UserAlreadyInRoomError());
			}

			const room: Room | null = await this.roomRepository.findByMatchingId(
				matchingId,
				gameType
			);
			if (!room) {
				return err(new RoomNotFoundError(`Matching id is not found: ${matchingId}`));
			}
			if (room.status !== "waiting") {
				return err(
					new RoomInvalidStateError(`Room is not in waiting state: ${matchingId}`)
				);
			}
			if (room.isFull()) {
				return err(new RoomFullError(`Room is full: ${matchingId}`));
			}

			await this.joinRoom.execute(room.room_id, user);

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(room.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients
				this.broadcastRoomStatusOnChange(updatedRoom);

				// トーナメントルームが満員になってもオーナーの手動開始を待つ
				if (updatedRoom.game_type === "tournament" && updatedRoom.isFull()) {
					console.log(
						`[RoomService] Tournament room ${updatedRoom.room_id} is full, waiting for owner to start tournament`
					);
				}

				return ok(updatedRoom);
			}

			return ok(room);
		} catch (error) {
			console.error(`Critical error on updating room:`, error);
			return err(new Error("Critical error on updating room"));
		}
	}

	public async createTournamentRoom(
		user: User,
		maxParticipants: number = 4
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		if (this.wsService.isUserConnected(user.user_id)) {
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create(
				"tournament",
				maxParticipants,
				false,
				user.user_id
			);

			await this.joinRoom.execute(newRoom.room_id, user);

			this.uow.commit();

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(newRoom.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients with delay
				this.broadcastRoomStatusOnChange(updatedRoom);

				// Initialize tournament and broadcast tournament status
				if (this.tournamentGameManager) {
					try {
						await this.tournamentGameManager.initializeTournamentFromRoom(updatedRoom);
						console.log(
							`[RoomService] Successfully initialized tournament for room ${updatedRoom.room_id}`
						);
					} catch (error) {
						console.error(
							`[RoomService] Error initializing tournament for room ${updatedRoom.room_id}:`,
							error
						);
					}
				} else {
					console.warn(
						`[RoomService] TournamentGameManager not set, cannot initialize tournament for room ${updatedRoom.room_id}`
					);
				}
			}

			return ok(newRoom);
		} catch (error) {
			this.uow.rollback();
			return err(Error("Failed to create tournament room"));
		}
	}

	public async setPlayerReadyByMatchingId(
		roomMatchingId: number,
		userId: number
	): Promise<Result<Room, RoomNotFoundError | RoomInvalidStateError | Error>> {
		const room = await this.roomRepository.findByMatchingId(roomMatchingId, "duel");
		if (!room) {
			return err(new RoomNotFoundError(`Room with matching ID ${roomMatchingId} not found.`));
		}
		return this.setPlayerReady(room.room_id, userId);
	}

	public async setPlayerReady(
		roomId: number,
		userId: number
	): Promise<Result<Room, RoomNotFoundError | RoomInvalidStateError | Error>> {
		const room = await this.roomRepository.findByRoomId(roomId);
		if (!room) {
			return err(new RoomNotFoundError(`Room with ID ${roomId} not found.`));
		}

		if (room.status !== "waiting") {
			return err(
				new RoomInvalidStateError(`Room with ID ${roomId} is not in waiting state.`)
			);
		}

		const participant = room.participants.find((p) => p.user_id === userId);
		if (!participant) {
			return err(new Error(`User ${userId} not found in room ${roomId}.`));
		}

		// Duelゲーム用のマッチを作成または取得
		let match: Match;
		try {
			// 既存のマッチがあるか確認（waitingまたはin_progressステータスのみ）
			const existingMatches = await this.matchRepository.findByRoomId(roomId);
			const activeMatch = existingMatches.find(
				(m) => m.status === "waiting" || m.status === "in_progress"
			);

			if (activeMatch) {
				match = activeMatch;
			} else {
				// アクティブなマッチが存在しない場合は新規作成（最初のプレイヤーのみ）
				match = await this.matchRepository.create(roomId, [userId, null] as [
					number,
					number | null,
				]);
				console.log(
					`[RoomService] Created new match ${match.match_id} for duel room ${roomId} with first player ${userId}`
				);
			}
		} catch (error) {
			console.error(`[RoomService] Error creating/getting match for room ${roomId}:`, error);
			return err(new Error("Failed to create or get match for duel room"));
		}

		// 2番目のプレイヤーの場合、マッチに参加者として追加
		const addParticipantResult = await this.matchRepository.addParticipant(
			match.match_id,
			userId
		);
		if (!addParticipantResult) {
			return err(new Error(`Failed to add user ${userId} to match ${match.match_id}`));
		}

		// match_participants.is_ready を更新
		const updateResult = await this.matchRepository.setMatchParticipantReady(
			match.match_id,
			userId,
			true
		);

		if (!updateResult) {
			return err(
				new Error(
					`Failed to update ready status for user ${userId} in match ${match.match_id}`
				)
			);
		}

		// Re-fetch room to get updated data
		const updatedRoom = await this.roomRepository.findByRoomId(roomId);
		if (!updatedRoom) {
			return err(
				new RoomNotFoundError(
					`Room with ID ${roomId} not found after updating ready status.`
				)
			);
		}

		// Broadcast updated room status
		await this.broadcastRoomStatus(updatedRoom);

		// Check if all participants are ready using match_participants
		const readyStates = await this.matchRepository.getMatchParticipantReadyStates(
			match.match_id
		);
		const allParticipantIds = updatedRoom.participants.map((p) => p.user_id);
		const allReady = allParticipantIds.every((id) => readyStates.get(id) === true);

		if (allReady && updatedRoom.participants.length === updatedRoom.max_participants) {
			// All players are ready, trigger game start
			try {
				console.log(
					`[RoomService] All players ready, starting game for match ${match.match_id}`
				);

				// 最新のマッチ情報をDBから取得（参加者情報を更新するため）
				const updatedMatch = await this.matchRepository.findById(match.match_id);
				if (!updatedMatch) {
					throw new Error(`Match ${match.match_id} not found when trying to start game`);
				}

				// ゲーム設定をDBから取得
				const gameSettingsData = await this.gameSettingsRepository.findByRoomId(
					updatedRoom.room_id
				);
				const ballSpeed = gameSettingsData?.ball_speed || 10; // デフォルト値として10を使用
				console.log(
					`[RoomService] Room ${updatedRoom.room_id}: DB ball_speed = ${gameSettingsData?.ball_speed}, final ballSpeed = ${ballSpeed}`
				);
				const gameSetting = new GameSetting(updatedRoom.room_id, ballSpeed);

				await this.gameManager.startNewGame(updatedMatch, gameSetting);
			} catch (error) {
				console.error(`[RoomService] ❌ Failed to start game:`, error);
			}
		}

		return ok(updatedRoom);
	}

	/**
	 * プレイヤーをルームから退出させる（切断時など）
	 */
	public async removePlayerFromRoom(roomId: number, userId: number): Promise<void> {
		try {
			const room = await this.roomRepository.findByRoomId(roomId);
			if (!room) {
				return;
			}

			// プレイヤーが実際にルームにいるか確認
			const participantExists = room.participants.some((p) => p.user_id === userId);
			if (!participantExists) {
				return;
			}

			// トーナメントルームの場合、プレイヤー離脱によりトーナメントを強制終了
			if (room.game_type === "tournament" && this.tournamentGameManager) {
				console.log(
					`[RoomService] Player ${userId} leaving tournament room ${roomId}, checking for tournament termination`
				);
				const terminationResult =
					await this.tournamentGameManager.terminateTournamentDueToDisconnection(
						roomId,
						userId
					);
				if (terminationResult) {
					console.log(
						`[RoomService] Tournament terminated successfully due to player ${userId} disconnection`
					);
					return; // トーナメント終了時は、これ以上の処理は不要
				}
			}

			// プレイヤーをルームから削除
			room.participants = room.participants.filter((p) => p.user_id !== userId);

			// オーナーが退出した場合の処理
			if (room.owner_id === userId) {
				if (room.participants.length > 0) {
					// 残りのプレイヤーの中から新しいオーナーを選択
					room.owner_id = room.participants[0].user_id;
				} else {
					// 誰も残っていない場合はオーナーをnullに
					room.owner_id = null;
				}
			}

			// ルーム状態を更新
			await this.roomRepository.update(room);

			// 残りのプレイヤーに更新を通知（即座に + 遅延ありの両方で確実に送信）
			if (room.participants.length > 0) {
				console.log(
					`[RoomService] Broadcasting room status after player ${userId} removal from room ${roomId}`
				);
				await this.broadcastRoomStatus(room); // 即座に送信
				await this.broadcastRoomStatusOnChange(room); // 追加で遅延送信（WebSocket接続が安定するまで）
			}
		} catch (error) {
			// Error removing player, but continue
		}
	}
}
