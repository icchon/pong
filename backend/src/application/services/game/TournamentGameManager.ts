import { Match } from "../../../domain/entities/Match";
import { Tournament } from "../../../domain/entities/Tournament";
import { TournamentMatch } from "../../../domain/entities/TournamentMatch";
import { User } from "../../../domain/entities/User";
import { GameService, PlayerInput } from "./GameService";
import { GameManager } from "./GameManager";
import { WsService } from "../../ws/WsService";
import { TournamentService, NextMatchResult } from "../../../domain/services/TournamentService";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import { GameSetting } from "../../../domain/game/GameSetting";
import {
	TournamentStatusData,
	TournamentBracketData,
	TournamentMatchInfo,
	TournamentPlayer,
} from "@pong/shared/types/tournament";
import { StatsService } from "../../../domain/services/StatsService";
import { Result, ok, err } from "neverthrow";
import logger from "../../../infrastructure/logging/logging";

export class TournamentGameManager {
	private activeTournaments: Map<number, Tournament> = new Map();
	private currentMatches: Map<number, Match> = new Map(); // tournamentId -> current match (one at a time)
	private roomToTournament: Map<number, number> = new Map(); // roomId -> tournamentId
	private gameManager: GameManager;

	constructor(
		private readonly tournamentService: TournamentService,
		private readonly tournamentRepository: ITournamentRepository,
		private readonly matchRepository: IMatchRepository,
		private readonly userRepository: IUserRepository,
		private readonly roomRepository: IRoomRepository,
		private readonly gameSettingsRepository: IGameSettingsRepository,
		private readonly wsService: WsService,
		private readonly statsService?: StatsService
	) {
		this.gameManager = new GameManager(
			userRepository,
			wsService,
			roomRepository,
			gameSettingsRepository,
			statsService,
			matchRepository
		);
	}

	// Room作成時のトーナメント初期化
	public async initializeTournamentFromRoom(room: any): Promise<void> {
		// Tournamentエンティティを作成（ブラケット割り当てはまだしない）
		const tournament = await this.createTournamentFromRoom(room, room.participants);

		// 同じroom_idを持つ古いトーナメントをクリーンアップ
		this.cleanupTournamentsForRoom(room.room_id);

		// トーナメントをアクティブリストに追加
		// 重複チェック
		if (this.activeTournaments.has(tournament.tournament_id)) {
			logger.error(
				`[TournamentGameManager] ERROR: Tournament ${tournament.tournament_id} already exists in activeTournaments!`
			);
		}

		this.activeTournaments.set(tournament.tournament_id, tournament);
		this.roomToTournament.set(room.room_id, tournament.tournament_id);

		// 初期状態のトーナメントステータスをブロードキャスト
		await this.broadcastTournamentStatus(tournament.tournament_id);
	}

	// Room ready完了時のトーナメント開始
	public async startTournamentFromRoom(room: any): Promise<void> {
		// ルームのプレイヤーリストをランダムにシャッフル（ブラケット割り当て）
		const shuffledParticipants = [...room.participants].sort(() => Math.random() - 0.5);

		// Tournamentエンティティを作成またはルームに紐づけ
		const tournament = await this.createTournamentFromRoom(room, shuffledParticipants);

		// 最初のラウンドのマッチを作成（左側から開始）
		const initialMatches = await this.tournamentService.createInitialMatches(tournament);
		if (initialMatches.length === 0) {
			throw new Error("Failed to create initial matches");
		}

		// 同じroom_idを持つ古いトーナメントをクリーンアップ
		this.cleanupTournamentsForRoom(tournament.room_id);
		if (this.activeTournaments.has(tournament.tournament_id)) {
			logger.error(
				`[TournamentGameManager] ERROR: Tournament ${tournament.tournament_id} already exists in activeTournaments!`
			);
		}
		this.activeTournaments.set(tournament.tournament_id, tournament);
		this.roomToTournament.set(room.room_id, tournament.tournament_id);
		room.status = "in_progress";
		await this.roomRepository.update(room);

		// トーナメント状態をブロードキャスト
		await this.broadcastTournamentStatus(tournament.tournament_id);
		await this.broadcastTournamentBracket(tournament.tournament_id);

		// 最初のマッチを開始（1試合ずつ）
		const firstMatch = initialMatches[0];
		const player1Id = firstMatch.participant_ids[0];
		const player2Id = firstMatch.participant_ids[1];
		await this.startNextMatch(tournament.tournament_id, firstMatch);
	}

	// WebSocketメッセージハンドラー：トーナメント開始
	public async handleTournamentStart(roomMatchingId: number, userId: number): Promise<void> {
		const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
		if (!room) {
			logger.error(
				`[TournamentGameManager] Room not found for roomMatchingId: ${roomMatchingId}`
			);
			return;
		}
		if (room.owner_id !== userId) {
			logger.warn(
				`[TournamentGameManager] User ${userId} is not the owner of room ${room.room_id} (owner: ${room.owner_id})`
			);
			return;
		}

		// 人数が揃っているかチェック
		if (room.participants.length < room.max_participants) {
			logger.warn(
				`[TournamentGameManager] Not enough participants: ${room.participants.length}/${room.max_participants}`
			);
			return;
		}

		// 既にトーナメントが進行中かチェック
		if (room.status === "in_progress") {
			logger.warn(
				`[TournamentGameManager] Tournament already in progress for room ${room.room_id}`
			);
			return;
		}

		// トーナメント開始
		await this.startTournamentFromRoom(room);
	}

	/**
	 * 既存のトーナメントの状況をチェックし、必要に応じて結果を送信する
	 * デバッグ/復旧用の機能
	 */
	public async checkAndSendCompletedTournamentResults(roomId: number): Promise<void> {
		// roomIdからtournamentIdを取得
		const tournamentId = this.roomToTournament.get(roomId);
		if (!tournamentId) {
			logger.warn(`[TournamentGameManager] No tournament mapping found for room ${roomId}`);
			return;
		}

		// tournamentを確認
		let tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			// データベースから直接取得を試す
			const dbTournament = await this.tournamentRepository.findById(roomId, tournamentId);
			if (dbTournament) {
				tournament = dbTournament;
				this.activeTournaments.set(tournamentId, tournament);
			}
		}

		if (!tournament) {
			logger.warn(`[TournamentGameManager] Tournament ${tournamentId} not found`);
			return;
		}

		// 全マッチをチェック
		const tournamentMatches =
			await this.tournamentRepository.findTournamentMatchesByTournamentId(tournamentId);
		const allMatches = await Promise.all(
			tournamentMatches.map((tm) => this.matchRepository.findById(tm.match_id))
		);
		const validMatches = allMatches.filter((m) => m !== null) as Match[];
		const allFinished = validMatches.every((m) => m.status === "finished");

		if (allFinished && tournament.status !== "finished") {
			// 最終マッチの勝者を特定
			const finalRound = Math.ceil(Math.log2(tournament.participant_ids.length));
			const finalMatch = tournamentMatches.find((tm) => tm.round_number === finalRound);

			if (finalMatch) {
				const match = await this.matchRepository.findById(finalMatch.match_id);
				if (match && match.winner_id && match.status === "finished") {
					// トーナメントを終了状態に設定
					await this.finishTournament(tournamentId, match.winner_id);
				}
			}
		} else if (tournament.status === "finished") {
			// 既に終了している場合は、結果を再送信
			await this.broadcastTournamentStatus(tournamentId);
		}
	}

	// ルームからTournamentエンティティを作成
	private async createTournamentFromRoom(
		room: any,
		shuffledParticipants: any[]
	): Promise<Tournament> {
		// DBに保存
		const participantIds = shuffledParticipants.map((p) => p.user_id);

		const createdTournament = await this.tournamentRepository.create(
			room.room_id,
			participantIds
		);

		if (!createdTournament) {
			throw new Error(`Failed to create tournament for room ${room.room_id}`);
		}

		return createdTournament;
	}

	public async startTournament(tournamentId: number): Promise<Result<void, Error>> {
		const tournament = await this.tournamentRepository.findById(0, tournamentId);
		if (!tournament) {
			return err(new Error(`Tournament ${tournamentId} not found`));
		}

		// 同じroom_idを持つ古いトーナメントをクリーンアップ
		this.cleanupTournamentsForRoom(tournament.room_id);

		if (this.activeTournaments.has(tournamentId)) {
			logger.error(
				`[TournamentGameManager] ERROR: Tournament ${tournamentId} already exists in activeTournaments!`
			);
		}
		this.activeTournaments.set(tournamentId, tournament);

		// 最初のラウンドのマッチを作成
		const initialMatches = await this.tournamentService.createInitialMatches(tournament);
		if (initialMatches.length === 0) {
			return err(new Error("Failed to create initial matches"));
		}

		// トーナメント状態をブロードキャスト
		await this.broadcastTournamentStatus(tournamentId);
		await this.broadcastTournamentBracket(tournamentId);

		// 最初のマッチを開始（1つずつ進行）
		const firstMatch = initialMatches[0];
		await this.startNextMatch(tournamentId, firstMatch);

		return ok(undefined);
	}

	public async handleMatchEnd(tournamentId: number, match: Match): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.error(`Tournament ${tournamentId} not found in active tournaments`);
			return;
		}

		// マッチは既にGameServiceで終了済み
		this.currentMatches.delete(tournamentId);

		// マッチ結果をブロードキャスト
		await this.broadcastMatchEnd(tournamentId, match);

		// 小さな遅延を追加してデータベース更新の完了を確保
		await new Promise((resolve) => setTimeout(resolve, 100));

		// マッチ終了後にブラケット状態を更新
		await this.broadcastTournamentBracket(tournamentId);

		// 次のマッチを決定

		const nextMatchResult = await this.tournamentService.findNextMatch(tournamentId, match);

		if (nextMatchResult.isErr()) {
			logger.error(
				`[TournamentGameManager] Error finding next match:`,
				nextMatchResult.error
			);
			return;
		}

		const nextStep = nextMatchResult.value;

		switch (nextStep.type) {
			case "TOURNAMENT_FINISHED":
				await this.finishTournament(tournamentId, nextStep.winnerId);
				break;
			case "MATCH_START": {
				const setupResult = await this.tournamentService.setupNextMatch(
					tournamentId,
					match,
					nextStep
				);
				if (setupResult.isOk()) {
					await this.startNextMatch(tournamentId, setupResult.value);
				} else {
					logger.error(
						`[TournamentGameManager] Failed to setup next match:`,
						setupResult.error
					);
				}
				break;
			}
			case "WAITING_OPPONENT":
				// 現在のマッチがない = 前のマッチが終了している
				if (!this.currentMatches.has(tournamentId)) {
					const nextUnstartedMatch = await this.findNextUnstartedMatch(tournamentId);
					if (nextUnstartedMatch) {
						await this.startNextMatch(tournamentId, nextUnstartedMatch);
					} else {
						// 第1ラウンド完了 → 決勝戦のマッチ作成は MATCH_START で処理される
						await this.broadcastTournamentStatus(tournamentId);
						await this.broadcastTournamentBracket(tournamentId);
					}
				} else {
					await this.broadcastTournamentStatus(tournamentId);
					await this.broadcastTournamentBracket(tournamentId);
				}
				break;
			default:
				logger.error(`[TournamentGameManager] Unknown next step type:`, nextStep);
		}
	}

	private async startNextMatch(tournamentId: number, match: Match): Promise<void> {
		this.currentMatches.set(tournamentId, match);

		// マッチ参加者をready=falseで初期化
		for (const participantId of match.participant_ids) {
			await this.matchRepository.setMatchParticipantReady(
				match.match_id,
				participantId,
				false
			);
		}

		// トーナメント状態を更新（現在のマッチ情報を含む）
		await this.broadcastTournamentStatus(tournamentId);

		// ブラケット状態も更新
		await this.broadcastTournamentBracket(tournamentId);
	}

	private async actuallyStartMatch(tournamentId: number, match: Match): Promise<void> {
		try {
			// ゲーム設定を取得
			const gameSettings = await this.gameSettingsRepository.findByRoomId(match.room_id);
			if (!gameSettings) {
				throw new Error(`Game settings not found for room ${match.room_id}`);
			}
			const gameSetting = new GameSetting(match.room_id, gameSettings.ball_speed);
			const players = await Promise.all(
				match.participant_ids.map((id) => this.userRepository.findById(id))
			);
			const validPlayers = players.filter((p): p is User => p !== null);

			if (validPlayers.length !== match.participant_ids.length) {
				logger.error(
					`[TournamentGameManager] Player validation failed: expected ${match.participant_ids.length}, got ${validPlayers.length}`
				);
				throw new Error("Some players not found");
			}

			// Use GameManager to start the game with tournament callback
			const tournamentCallback = async (finishedMatch?: Match) => {
				// Clean up active game first
				this.gameManager.endGame(match.room_id);
				await this.onTournamentMatchEnd(tournamentId, finishedMatch || match);
			};

			// Tournament broadcaster function - sends messages to all tournament participants
			const tournamentBroadcaster = (message: string) => {
				const tournament = this.activeTournaments.get(tournamentId);
				if (tournament) {
					const messageObj = JSON.parse(message);

					let successCount = 0;
					let failCount = 0;

					for (const participantId of tournament.participant_ids) {
						const sent = this.wsService.sendMessageToUser(participantId, message);
						if (sent) {
							successCount++;
						} else {
							logger.warn(
								`[TournamentGameManager] Failed to send ${messageObj.type} to participant ${participantId}`
							);
							failCount++;
						}
					}
				} else {
					logger.warn(
						`[TournamentGameManager] Tournament ${tournamentId} not found in activeTournaments for broadcasting`
					);
				}
			};

			await this.gameManager.startNewGame(
				match,
				gameSetting,
				tournamentCallback,
				tournamentBroadcaster
			);
			const currentTournament = this.activeTournaments.get(tournamentId);
		} catch (error) {
			logger.error(
				`[TournamentGameManager] Error in actuallyStartMatch for match ${match.match_id}:`,
				error
			);
			throw error;
		}
	}

	private async findNextUnstartedMatch(tournamentId: number): Promise<Match | null> {
		try {
			// TournamentServiceを使って未開始のマッチを検索
			const findResult = await this.tournamentService.findPendingMatches(tournamentId);
			if (findResult.isErr()) {
				logger.error(
					`[TournamentGameManager] Error finding pending matches:`,
					findResult.error
				);
				return null;
			}

			const pendingMatches = findResult.value;

			// 最初の未開始マッチを返す
			return pendingMatches.length > 0 ? pendingMatches[0] : null;
		} catch (error) {
			logger.error(`[TournamentGameManager] Error finding unstarted match:`, error);
			return null;
		}
	}

	private async finishTournament(tournamentId: number, winnerId: number): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.error(`[TournamentGameManager] Tournament ${tournamentId} not found for finish`);
			return;
		}

		// Use the in-memory tournament object instead of fetching from database
		// to ensure we have the correct "in_progress" status
		const winner = await this.userRepository.findById(winnerId);
		if (!winner) {
			logger.error(`[TournamentGameManager] Winner user not found - winnerId: ${winnerId}`);
			return;
		}

		const finishSuccess = tournament.finish(winner);

		if (!finishSuccess) {
			logger.error(`[TournamentGameManager] Failed to finish tournament ${tournamentId}`);
			return;
		}

		// Update the tournament in database
		await this.tournamentRepository.update(tournament);
		this.activeTournaments.set(tournamentId, tournament);

		await this.broadcastTournamentStatus(tournamentId);

		// Send dedicated tournament results event to ensure all participants get the results
		await this.broadcastTournamentResults(tournamentId);

		// 最終ステータスをクライアントが受信する時間を与えてからクリーンアップ
		setTimeout(() => {
			this.cleanupTournament(tournamentId);
		}, 3000); // 3秒後にクリーンアップ
	}

	private async onTournamentMatchEnd(tournamentId: number, match: Match): Promise<void> {
		await this.handleMatchEnd(tournamentId, match);
	}

	public handlePlayerInput(tournamentId: number, input: PlayerInput): void {
		const match = this.currentMatches.get(tournamentId);
		if (match) {
			// プレイヤーが参加している進行中のマッチを見つける
			const playerMatch = match.participant_ids.includes(input.playerId) ? match : null;
			if (playerMatch) {
				this.gameManager.handlePlayerInput(playerMatch.room_id, input);
			} else {
				logger.warn(
					`[TournamentGameManager] Player ${input.playerId} not found in current match for tournament ${tournamentId}`
				);
			}
		} else {
			logger.warn(
				`[TournamentGameManager] No current matches found for tournament ${tournamentId}`
			);
		}
	}

	public async handlePlayerSurrender(tournamentId: number, userId: number): Promise<void> {
		const match = this.currentMatches.get(tournamentId);
		if (match) {
			// ユーザーが参加している進行中のマッチを見つける
			const playerMatch = match.participant_ids.includes(userId) ? match : null;
			if (playerMatch) {
				await this.gameManager.handleSurrender(playerMatch.room_id, userId);
			} else {
				logger.warn(
					`[TournamentGameManager] User ${userId} not found in current match for surrender in tournament ${tournamentId}`
				);
			}
		} else {
			logger.warn(
				`[TournamentGameManager] No current match found for surrender in tournament ${tournamentId}`
			);
		}
	}

	// Helper method to find tournament by actual room ID (not roomMatchingId)
	private findTournamentByActualRoomId(actualRoomId: number): number | null {
		// まず roomToTournament マッピングを使用（これが最も信頼できる）
		const tournamentIdFromMapping = this.roomToTournament.get(actualRoomId);
		if (tournamentIdFromMapping && this.activeTournaments.has(tournamentIdFromMapping)) {
			return tournamentIdFromMapping;
		}

		// データ整合性チェック - 同じroom_idを持つトーナメントが複数存在するかチェック
		const tournamentsWithSameRoomId = [];
		for (const [tournamentId, tournament] of this.activeTournaments.entries()) {
			if (tournament.room_id === actualRoomId) {
				tournamentsWithSameRoomId.push({
					tournamentId,
					room_id: tournament.room_id,
					status: tournament.status,
					created_at: tournament.created_at,
				});
			}
		}

		if (tournamentsWithSameRoomId.length > 1) {
			logger.error(
				`[TournamentGameManager] DATA INTEGRITY ERROR: Multiple tournaments found with same room_id=${actualRoomId}:`
			);
			logger.debug(JSON.stringify(tournamentsWithSameRoomId, null, 2));

			// 現在進行中のマッチを持つトーナメントを優先
			for (const tournament of tournamentsWithSameRoomId) {
				if (this.currentMatches.has(tournament.tournamentId)) {
					return tournament.tournamentId;
				}
			}

			// フォールバック: 最新のトーナメントを選択
			const latestTournament = tournamentsWithSameRoomId.sort(
				(a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
			)[0];
			return latestTournament.tournamentId;
		}

		// 単一のトーナメントが見つかった場合
		for (const [tournamentId, tournament] of this.activeTournaments.entries()) {
			if (tournament.room_id === actualRoomId) {
				return tournamentId;
			}
		}

		logger.warn(`[TournamentGameManager] No tournament found for actualRoomId ${actualRoomId}`);
		return null;
	}

	// WebSocket handlers - these receive roomMatchingId from client
	public async handlePlayerInputByRoomMatchingId(
		roomMatchingId: number,
		input: PlayerInput
	): Promise<void> {
		// roomMatchingIdから実際のroomを取得
		const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
		if (!room) {
			logger.error(
				`[TournamentGameManager] *** ERROR *** Room not found for roomMatchingId ${roomMatchingId}`
			);
			return;
		}

		const actualRoomId = room.room_id;

		const tournamentId = this.findTournamentByActualRoomId(actualRoomId);
		if (tournamentId !== null) {
			const tournament = this.activeTournaments.get(tournamentId);
			this.handlePlayerInput(tournamentId, input);
		} else {
			logger.error(
				`[TournamentGameManager] *** ERROR *** No active tournament found for actualRoomId ${actualRoomId} (roomMatchingId: ${roomMatchingId})`
			);
			logger.debug(
				`[TournamentGameManager] Active tournaments:`,
				Array.from(this.activeTournaments.entries()).map(
					([id, t]) => `${id}:actualRoomId=${t.room_id}:${t.status}`
				)
			);
		}
	}

	public async handlePlayerSurrenderByRoomMatchingId(
		roomMatchingId: number,
		userId: number
	): Promise<void> {
		// roomMatchingIdから実際のroomを取得
		const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
		if (!room) {
			logger.warn(
				`[TournamentGameManager] Room not found for roomMatchingId ${roomMatchingId}`
			);
			return;
		}

		const actualRoomId = room.room_id;

		const tournamentId = this.findTournamentByActualRoomId(actualRoomId);
		if (tournamentId !== null) {
			await this.handlePlayerSurrender(tournamentId, userId);
		} else {
			logger.warn(
				`[TournamentGameManager] No active tournament found for actualRoomId ${actualRoomId} (roomMatchingId: ${roomMatchingId})`
			);
			logger.debug(
				`[TournamentGameManager] Active tournaments:`,
				Array.from(this.activeTournaments.entries()).map(
					([id, t]) => `${id}:actualRoomId=${t.room_id}`
				)
			);
		}
	}

	public async handlePlayerDisconnect(tournamentId: number, userId: number): Promise<void> {
		const match = this.currentMatches.get(tournamentId);
		if (match) {
			await this.gameManager.handleDisconnect(match.room_id, userId);
		}
	}

	private cleanupTournamentsForRoom(roomId: number): void {
		const tournamentsToCleanup: number[] = [];

		// 同じroom_idを持つ全てのトーナメントを見つける
		for (const [tournamentId, tournament] of this.activeTournaments.entries()) {
			if (tournament.room_id === roomId) {
				tournamentsToCleanup.push(tournamentId);
			}
		}

		// 見つかったトーナメントをクリーンアップ
		for (const tournamentId of tournamentsToCleanup) {
			this.cleanupTournament(tournamentId);
		}
	}

	private cleanupTournament(tournamentId: number): void {
		const tournament = this.activeTournaments.get(tournamentId);
		if (tournament) {
			this.roomToTournament.delete(tournament.room_id);
		}
		this.activeTournaments.delete(tournamentId);
		this.currentMatches.delete(tournamentId);
	}

	// 途中離脱によるトーナメント強制終了
	public async terminateTournamentDueToDisconnection(
		roomId: number,
		disconnectedUserId: number
	): Promise<boolean> {
		const tournamentId = this.roomToTournament.get(roomId);
		if (!tournamentId) {
			return false;
		}

		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			return false;
		}

		// トーナメントが進行中の場合のみ強制終了（開始前のleaveは対象外）
		if (tournament.status !== "in_progress") {
			return false;
		}

		// 現在進行中のマッチがあれば停止
		const currentMatch = this.currentMatches.get(tournamentId);
		if (currentMatch) {
			this.gameManager.endGame(tournament.room_id);
		}

		// トーナメントを強制終了状態にする
		tournament.status = "finished";
		tournament.finished_at = new Date();
		tournament.updated_at = new Date();
		// 勝者は設定しない（途中離脱のため）
		tournament.winner_id = null;

		try {
			// データベースに状態を保存
			await this.tournamentRepository.update(tournament);

			// Roomの状態を"finished"に更新し、参加者をクリア
			const room = await this.roomRepository.findByRoomId(tournament.room_id);
			if (room) {
				room.status = "finished";
				room.participants = []; // 参加者をクリア
				await this.roomRepository.update(room);
			} else {
				logger.warn(
					`[TournamentGameManager] Room not found for tournament room_id ${tournament.room_id}`
				);
			}

			// トーナメント終了をブロードキャスト
			await this.broadcastTournamentTermination(tournamentId, disconnectedUserId);

			// クリーンアップ
			this.cleanupTournament(tournamentId);

			return true;
		} catch (error) {
			logger.error(
				`[TournamentGameManager] Error terminating tournament ${tournamentId}:`,
				error
			);
			return false;
		}
	}

	// トーナメント強制終了通知
	private async broadcastTournamentTermination(
		tournamentId: number,
		disconnectedUserId: number
	): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) return;

		const room = await this.roomRepository.findByRoomId(tournament.room_id);
		if (!room) return;

		const terminationMessage = {
			type: "tournament.terminated",
			data: {
				tournamentId: tournamentId,
				reason: "player_disconnected",
				disconnectedUserId: disconnectedUserId,
				message: "Tournament has been terminated due to a player disconnection.",
			},
		};

		const endMessage = {
			type: "tournament.end",
			data: {},
		};

		// 全ての参加者に通知
		for (const participant of tournament.participant_ids) {
			this.wsService.sendMessageToUser(participant, JSON.stringify(terminationMessage));
			this.wsService.sendMessageToUser(participant, JSON.stringify(endMessage));
		}
	}

	public getActiveMapSizes(): {
		activeTournaments: number;
		currentMatches: number;
		roomToTournament: number;
	} {
		return {
			activeTournaments: this.activeTournaments.size,
			currentMatches: this.currentMatches.size,
			roomToTournament: this.roomToTournament.size,
		};
	}

	public logMapStates(): void {
		logger.debug(`[TournamentGameManager] Map sizes:`, this.getActiveMapSizes());
		logger.debug(
			`[TournamentGameManager] activeTournaments:`,
			Array.from(this.activeTournaments.entries()).map(
				([id, t]) => `${id}:room_id=${t.room_id}`
			)
		);
		logger.debug(
			`[TournamentGameManager] currentMatches:`,
			Array.from(this.currentMatches.entries()).map(
				([id, m]) => `${id}:match_id=${m.match_id}`
			)
		);
		logger.debug(
			`[TournamentGameManager] roomToTournament:`,
			Object.fromEntries(this.roomToTournament)
		);
	}

	// Public method to get tournament status data (for state restoration)
	public async getTournamentStatus(roomId: number): Promise<TournamentStatusData | null> {
		const tournamentId = this.roomToTournament.get(roomId);
		if (!tournamentId) {
			logger.warn(`[TournamentGameManager] No tournament found for room ${roomId}`);
			return null;
		}

		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.warn(
				`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`
			);
			return null;
		}

		return await this.buildTournamentStatusData(tournamentId, tournament);
	}

	// Public method to get tournament bracket data (for state restoration)
	public async getTournamentBracket(roomId: number): Promise<TournamentBracketData | null> {
		const tournamentId = this.roomToTournament.get(roomId);
		if (!tournamentId) {
			logger.warn(`[TournamentGameManager] No tournament found for room ${roomId}`);
			return null;
		}

		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.warn(
				`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`
			);
			return null;
		}

		return await this.buildTournamentBracketData(tournamentId);
	}

	private async buildTournamentBracketData(tournamentId: number): Promise<TournamentBracketData> {
		const tournamentMatches =
			await this.tournamentRepository.findTournamentMatchesByTournamentId(tournamentId);

		const rounds: { round_number: number; matches: TournamentMatchInfo[] }[] = [];

		// ラウンドごとにグループ化
		const roundMap = new Map<number, TournamentMatchInfo[]>();

		for (const tmatch of tournamentMatches) {
			const match = await this.matchRepository.findById(tmatch.match_id);
			if (!match) {
				logger.warn(
					`[TournamentGameManager] Match ${tmatch.match_id} not found in database`
				);
				continue;
			}

			const matchInfo = await this.buildMatchInfo(tmatch, match);

			if (!roundMap.has(tmatch.round_number)) {
				roundMap.set(tmatch.round_number, []);
			}
			roundMap.get(tmatch.round_number)!.push(matchInfo);
		}

		// Map を配列に変換
		for (const [roundNumber, matches] of roundMap.entries()) {
			rounds.push({ round_number: roundNumber, matches });
		}

		// ラウンド番号でソート
		rounds.sort((a, b) => a.round_number - b.round_number);

		return {
			tournament_id: tournamentId.toString(),
			rounds,
		};
	}

	private async buildTournamentStatusData(
		tournamentId: number,
		tournament: Tournament
	): Promise<TournamentStatusData> {
		const currentMatch = this.currentMatches.get(tournamentId);

		// 現在のマッチ情報を取得
		let currentMatchInfo: TournamentMatchInfo | null = null;
		if (currentMatch) {
			const tournamentMatchData =
				await this.tournamentRepository.findTournamentMatchByMatchId(currentMatch.match_id);
			if (tournamentMatchData) {
				currentMatchInfo = await this.buildMatchInfo(tournamentMatchData, currentMatch);
			}
		}

		const totalRounds = Math.ceil(Math.log2(tournament.participant_ids.length));
		// トーナメント完了時は最終ラウンドを表示、進行中は現在のマッチのラウンド
		const currentRound =
			tournament.status === "finished" ? totalRounds : currentMatchInfo?.round_number || 1;

		// 勝者情報を取得
		let winner: TournamentPlayer | null = null;
		if (tournament.winner_id) {
			const winnerUser = await this.userRepository.findById(tournament.winner_id);
			if (winnerUser) {
				winner = {
					id: winnerUser.user_id.toString(),
					name: winnerUser.name,
					ready: true,
				};
			}
		}

		const statusData: TournamentStatusData = {
			tournament_id: tournamentId.toString(),
			status: tournament.status,
			total_participants: tournament.participant_ids.length,
			current_participants: tournament.participant_ids.length,
			max_participants: tournament.max_participants,
			current_round: currentRound,
			total_rounds: totalRounds,
			current_match: currentMatchInfo,
			next_matches: [], // TODO: 実装
			winner: winner,
		};

		return statusData;
	}

	private async broadcastTournamentStatus(tournamentId: number): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.warn(
				`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`
			);
			return;
		}

		// Get current room participants (includes spectators who joined mid-tournament)
		const room = await this.roomRepository.findByRoomId(tournament.room_id);
		if (!room) {
			logger.warn(
				`[TournamentGameManager] Room ${tournament.room_id} not found for status broadcast`
			);
			return;
		}

		// Use the shared status building logic
		const statusData = await this.buildTournamentStatusData(tournamentId, tournament);

		const message = JSON.stringify({
			type: "tournament.status",
			data: statusData,
		});

		// Send to all current room participants (includes spectators)
		for (const participant of room.participants) {
			const sent = this.wsService.sendMessageToUser(participant.user_id, message);
			if (!sent) {
				logger.error(
					`[TournamentGameManager] Failed to send tournament.status to user ${participant.user_id}`
				);
			}
		}
	}

	private async broadcastTournamentBracket(tournamentId: number): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) {
			logger.warn(
				`[TournamentGameManager] Tournament ${tournamentId} not found for bracket broadcast`
			);
			return;
		}

		// Get current room participants (includes spectators who joined mid-tournament)
		const room = await this.roomRepository.findByRoomId(tournament.room_id);
		if (!room) {
			logger.warn(
				`[TournamentGameManager] Room ${tournament.room_id} not found for bracket broadcast`
			);
			return;
		}

		// Use the shared bracket building logic
		const bracketData = await this.buildTournamentBracketData(tournamentId);

		const message = JSON.stringify({
			type: "tournament.bracket",
			data: bracketData,
		});

		// Send to all current room participants (includes spectators)
		for (const participant of room.participants) {
			const sent = this.wsService.sendMessageToUser(participant.user_id, message);
			if (!sent) {
				logger.warn(
					`[TournamentGameManager] Failed to send tournament.bracket to user ${participant.user_id}`
				);
			}
		}
	}

	private async broadcastMatchStart(tournamentId: number, match: Match): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) return;

		const tournamentMatchData = await this.tournamentRepository.findTournamentMatchByMatchId(
			match.match_id
		);
		if (!tournamentMatchData) return;

		const matchInfo = await this.buildMatchInfo(tournamentMatchData, match);

		// TournamentRender component用のgame.renderデータも送信
		const players = await Promise.all(
			match.participant_ids.map(async (id) => {
				const user = await this.userRepository.findById(id);
				return user
					? {
							id: user.user_id.toString(),
							name: user.name,
							x: 250, // デフォルト位置
							y: id === match.participant_ids[0] ? 15 : 785, // 上下に配置
							score: 0,
						}
					: null;
			})
		);

		const validPlayers = players.filter((p) => p !== null);

		if (validPlayers.length === 2) {
			const gameRenderData = {
				ball: {
					pos: { x: 300, y: 400 },
					direction: { x: 1, y: 0 },
				},
				players: validPlayers,
			};

			const gameRenderMessage = JSON.stringify({
				type: "game.render",
				data: gameRenderData,
			});

			// 全参加者にゲームレンダーデータもブロードキャスト
			for (const participantId of tournament.participant_ids) {
				this.wsService.sendMessageToUser(participantId, gameRenderMessage);
			}
		}
	}

	private async broadcastMatchEnd(tournamentId: number, match: Match): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament) return;
	}

	private async buildMatchInfo(
		tournamentMatch: TournamentMatch,
		match: Match
	): Promise<TournamentMatchInfo> {
		const player1User =
			match.participant_ids.length > 0
				? await this.userRepository.findById(match.participant_ids[0])
				: null;
		const player2User =
			match.participant_ids.length > 1
				? await this.userRepository.findById(match.participant_ids[1])
				: null;

		// 実際のready状態を取得
		const readyStates = await this.matchRepository.getMatchParticipantReadyStates(
			match.match_id
		);

		const player1: TournamentPlayer | null = player1User
			? {
					id: player1User.user_id.toString(),
					name: player1User.name,
					ready: readyStates.get(player1User.user_id) || false,
				}
			: null;

		const player2: TournamentPlayer | null = player2User
			? {
					id: player2User.user_id.toString(),
					name: player2User.name,
					ready: readyStates.get(player2User.user_id) || false,
				}
			: null;

		return {
			match_id: match.match_id.toString(),
			round_number: tournamentMatch.round_number,
			match_order_in_round: tournamentMatch.match_order_in_round,
			player1,
			player2,
			winner_id: match.winner_id?.toString() || null,
			status: match.status,
			is_bye: tournamentMatch.is_bye,
		};
	}

	public async setPlayerReady(roomMatchingId: number, userId: number): Promise<void> {
		// roomMatchingIdから実際のroomを取得
		const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
		if (!room) {
			logger.warn(
				`[TournamentGameManager] Room not found for roomMatchingId ${roomMatchingId}`
			);
			return;
		}

		// roomIdからtournamentIdを取得
		const tournamentId = this.roomToTournament.get(room.room_id);
		if (!tournamentId) {
			logger.warn(`[TournamentGameManager] No tournament found for roomId ${room.room_id}`);
			return;
		}

		// 現在のマッチを取得
		const currentMatch = this.currentMatches.get(tournamentId);
		if (!currentMatch) {
			logger.warn(`[TournamentGameManager] No current match in tournament ${tournamentId}`);
			return;
		}

		const currentMatchId = currentMatch.match_id;

		// プレイヤーをready状態に設定
		const success = await this.matchRepository.setMatchParticipantReady(
			currentMatchId,
			userId,
			true
		);
		if (!success) {
			logger.warn(
				`[TournamentGameManager] Failed to set player ${userId} ready for match ${currentMatchId}`
			);
			return;
		}

		// 両方のプレイヤーがready状態かチェック
		const readyStates =
			await this.matchRepository.getMatchParticipantReadyStates(currentMatchId);

		// すべてのプレイヤーがreadyかチェック
		const allReady = Array.from(readyStates.values()).every((isReady) => isReady === true);

		// 両方ready状態なら試合開始
		if (allReady && readyStates.size >= 2) {
			await this.startGameForCurrentMatch(room.room_id, currentMatchId);
		}

		// トーナメント状況をブロードキャスト
		await this.broadcastTournamentStatus(tournamentId);
		await this.broadcastTournamentBracket(tournamentId);
	}

	private async startGameForCurrentMatch(roomId: number, matchId: number): Promise<void> {
		// マッチ情報を取得
		const match = await this.matchRepository.findById(matchId);
		if (!match) {
			logger.warn(`[TournamentGameManager] Match ${matchId} not found`);
			return;
		}

		// roomIdからtournamentIdを取得
		const tournamentId = this.roomToTournament.get(roomId);
		if (!tournamentId) {
			logger.warn(`[TournamentGameManager] No tournament found for room ${roomId}`);
			return;
		}

		// トーナメント用のゲーム開始を呼び出し
		await this.actuallyStartMatch(tournamentId, match);
	}

	private async broadcastRoomStatus(roomId: number): Promise<void> {
		const room = await this.roomRepository.findByRoomId(roomId);
		if (!room) return;

		// 実際のゲーム設定を取得
		const gameSettingsData = await this.gameSettingsRepository.findByRoomId(roomId);
		if (!gameSettingsData) {
			throw new Error(`Game settings not found for room ${roomId}`);
		}
		const ballSpeed = gameSettingsData.ball_speed;

		const roomStatusMessage = {
			type: "room.status",
			data: {
				players: room.participants.map((p: any) => ({
					id: p.user_id.toString(),
					name: p.name,
					ready: p.is_ready,
				})),
				ownerId: room.owner_id?.toString(),
				isRandom: room.is_random,
				gameSettings: {
					ballSpeed: ballSpeed,
				},
			},
		};

		// room内の全参加者にブロードキャスト
		for (const participant of room.participants) {
			this.wsService.sendMessageToUser(
				participant.user_id,
				JSON.stringify(roomStatusMessage)
			);
		}
	}

	private async broadcastTournamentResults(tournamentId: number): Promise<void> {
		const tournament = this.activeTournaments.get(tournamentId);
		if (!tournament || tournament.status !== "finished") {
			logger.warn(
				`[TournamentGameManager] Tournament ${tournamentId} not found or not finished, skipping results broadcast`
			);
			logger.debug(
				`[TournamentGameManager] Tournament status check: tournament exists=${!!tournament}, status=${tournament?.status}`
			);
			return;
		}

		// Build tournament status data (inline logic from broadcastTournamentStatus)
		const currentMatch = this.currentMatches.get(tournamentId);
		let currentMatchInfo: TournamentMatchInfo | null = null;
		if (currentMatch) {
			const tournamentMatchData =
				await this.tournamentRepository.findTournamentMatchByMatchId(currentMatch.match_id);
			if (tournamentMatchData) {
				currentMatchInfo = await this.buildMatchInfo(tournamentMatchData, currentMatch);
			}
		}

		const totalRounds = Math.ceil(Math.log2(tournament.participant_ids.length));
		const currentRound =
			tournament.status === "finished" ? totalRounds : currentMatchInfo?.round_number || 1;

		// Get winner information
		let winner: TournamentPlayer | null = null;
		if (tournament.winner_id) {
			const winnerUser = await this.userRepository.findById(tournament.winner_id);
			if (winnerUser) {
				winner = {
					id: winnerUser.user_id.toString(),
					name: winnerUser.name,
					ready: true, // Winner is always ready
				};
			}
		}

		const tournamentStatus: TournamentStatusData = {
			tournament_id: tournamentId.toString(),
			status: tournament.status as "waiting" | "in_progress" | "finished",
			total_participants: tournament.participant_ids.length,
			current_participants: tournament.participant_ids.length,
			max_participants: tournament.participant_ids.length,
			current_round: currentRound,
			total_rounds: totalRounds,
			current_match: currentMatchInfo,
			next_matches: [], // For results display, we don't need next matches
			winner,
		};

		const resultsMessage = JSON.stringify({
			type: "tournament.results",
			data: tournamentStatus,
		});

		// Send to all tournament participants
		let successCount = 0;
		for (const participantId of tournament.participant_ids) {
			const sent = this.wsService.sendMessageToUser(participantId, resultsMessage);
			if (sent) {
				successCount++;
			} else {
				logger.warn(
					`[TournamentGameManager] Failed to send tournament.results to user ${participantId}`
				);
			}
		}
	}

	// broadcastTournamentRoomStatus は不要 - tournament.ready が存在しないため削除
}
