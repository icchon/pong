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
import { TournamentStatusData, TournamentBracketData, TournamentMatchStartData, TournamentMatchInfo, TournamentPlayer } from "@pong/shared/types/tournament";
import { StatsService } from "../../../domain/services/StatsService";
import { Result, ok, err } from "neverthrow";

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
        console.log(`[TournamentGameManager] Initializing tournament from room ${room.room_id}`);
        
        // Tournamentエンティティを作成（ブラケット割り当てはまだしない）
        const tournament = await this.createTournamentFromRoom(room, room.participants);
        
        // 同じroom_idを持つ古いトーナメントをクリーンアップ
        this.cleanupTournamentsForRoom(room.room_id);
        
        // トーナメントをアクティブリストに追加
        console.log(`[TournamentGameManager] Adding tournament ${tournament.tournament_id} with room_id=${room.room_id} to activeTournaments`);
        console.log(`[TournamentGameManager] Call stack:`, new Error().stack?.split('\n').slice(1, 4).join('\n'));
        
        // 重複チェック
        if (this.activeTournaments.has(tournament.tournament_id)) {
            console.error(`[TournamentGameManager] ERROR: Tournament ${tournament.tournament_id} already exists in activeTournaments!`);
        }
        
        this.activeTournaments.set(tournament.tournament_id, tournament);
        this.roomToTournament.set(room.room_id, tournament.tournament_id);
        console.log(`[TournamentGameManager] Set room ${room.room_id} -> tournament ${tournament.tournament_id} mapping`);
        
        // 初期状態のトーナメントステータスをブロードキャスト
        await this.broadcastTournamentStatus(tournament.tournament_id);
        
        console.log(`[TournamentGameManager] Tournament ${tournament.tournament_id} initialized for room ${room.room_id}`);
    }

    // Room ready完了時のトーナメント開始
    public async startTournamentFromRoom(room: any): Promise<void> {
        console.log(`[TournamentGameManager] Starting tournament from room ${room.room_id}`);
        
        // ルームのプレイヤーリストをランダムにシャッフル（ブラケット割り当て）
        const shuffledParticipants = [...room.participants].sort(() => Math.random() - 0.5);
        console.log(`[TournamentGameManager] Random bracket assignment:`, 
            shuffledParticipants.map(p => p.name || `User${p.user_id}`));
        
        // Tournamentエンティティを作成またはルームに紐づけ
        const tournament = await this.createTournamentFromRoom(room, shuffledParticipants);
        
        // 最初のラウンドのマッチを作成（左側から開始）
        const initialMatches = await this.tournamentService.createInitialMatches(tournament);
        if (initialMatches.length === 0) {
            throw new Error("Failed to create initial matches");
        }
        
        // 同じroom_idを持つ古いトーナメントをクリーンアップ
        this.cleanupTournamentsForRoom(tournament.room_id);
        
        console.log(`[TournamentGameManager] Adding tournament ${tournament.tournament_id} with room_id=${tournament.room_id} to activeTournaments (handleTournamentStart method)`);
        console.log(`[TournamentGameManager] Call stack:`, new Error().stack?.split('\n').slice(1, 4).join('\n'));
        if (this.activeTournaments.has(tournament.tournament_id)) {
            console.error(`[TournamentGameManager] ERROR: Tournament ${tournament.tournament_id} already exists in activeTournaments!`);
        }
        this.activeTournaments.set(tournament.tournament_id, tournament);
        this.roomToTournament.set(room.room_id, tournament.tournament_id);
        console.log(`[TournamentGameManager] Set room ${room.room_id} -> tournament ${tournament.tournament_id} mapping (handleTournamentStart)`);
        room.status = "in_progress";
        await this.roomRepository.update(room);
        
        // トーナメント状態をブロードキャスト
        await this.broadcastTournamentStatus(tournament.tournament_id);
        await this.broadcastTournamentBracket(tournament.tournament_id);
        
        // 最初のマッチを開始（1試合ずつ）
        const firstMatch = initialMatches[0];
        const player1Id = firstMatch.participant_ids[0];
        const player2Id = firstMatch.participant_ids[1];
        console.log(`[TournamentGameManager] Starting first match: ${player1Id} vs ${player2Id}`);
        await this.startNextMatch(tournament.tournament_id, firstMatch);
    }

    // WebSocketメッセージハンドラー：トーナメント開始
    public async handleTournamentStart(roomMatchingId: number, userId: number): Promise<void> {
        console.log(`[TournamentGameManager] handleTournamentStart called - roomMatchingId: ${roomMatchingId}, userId: ${userId}`);
        
        // ルームを取得（roomMatchingIdから検索）
        console.log(`[TournamentGameManager] Attempting to find room with roomMatchingId: ${roomMatchingId}`);
        const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
        if (!room) {
            console.error(`[TournamentGameManager] Room not found for roomMatchingId: ${roomMatchingId}`);
            
            // デバッグ: 利用可能なroomを確認
            try {
                console.log(`[TournamentGameManager] Checking if room exists in database...`);
                // ここで全てのroomを取得してデバッグ情報を出力
            } catch (error) {
                console.error(`[TournamentGameManager] Error checking room existence:`, error);
            }
            return;
        }
        console.log(`[TournamentGameManager] Room found: ${room.room_id}, status: ${room.status}, participants: ${room.participants.length}`);

        // オーナーのみがトーナメントを開始できる
        console.log(`[TournamentGameManager] Room owner: ${room.owner_id}, Current user: ${userId}`);
        console.log(`[TournamentGameManager] Room participants:`, room.participants.map(p => `${p.user_id}:${p.name}`));
        if (room.owner_id !== userId) {
            console.warn(`[TournamentGameManager] User ${userId} is not the owner of room ${room.room_id} (owner: ${room.owner_id})`);
            return;
        }

        // 人数が揃っているかチェック
        if (room.participants.length < room.max_participants) {
            console.warn(`[TournamentGameManager] Not enough participants: ${room.participants.length}/${room.max_participants}`);
            return;
        }

        // 既にトーナメントが進行中かチェック
        if (room.status === "in_progress") {
            console.warn(`[TournamentGameManager] Tournament already in progress for room ${room.room_id}`);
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
        console.log(`[TournamentGameManager] Checking completed tournament results for room ${roomId}`);
        
        // roomIdからtournamentIdを取得
        const tournamentId = this.roomToTournament.get(roomId);
        if (!tournamentId) {
            console.log(`[TournamentGameManager] No tournament mapping found for room ${roomId}`);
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
                console.log(`[TournamentGameManager] Loaded tournament ${tournamentId} from database`);
            }
        }

        if (!tournament) {
            console.log(`[TournamentGameManager] Tournament ${tournamentId} not found`);
            return;
        }

        // 全マッチをチェック
        const tournamentMatches = await this.tournamentRepository.findTournamentMatchesByTournamentId(tournamentId);
        const allMatches = await Promise.all(
            tournamentMatches.map(tm => this.matchRepository.findById(tm.match_id))
        );
        const validMatches = allMatches.filter(m => m !== null) as Match[];
        const allFinished = validMatches.every(m => m.status === "finished");

        if (allFinished && tournament.status !== "finished") {
            // 最終マッチの勝者を特定
            const finalRound = Math.ceil(Math.log2(tournament.participant_ids.length));
            const finalMatch = tournamentMatches.find(tm => tm.round_number === finalRound);
            
            if (finalMatch) {
                const match = await this.matchRepository.findById(finalMatch.match_id);
                if (match && match.winner_id && match.status === "finished") {
                    console.log(`[TournamentGameManager] Found completed tournament with winner ${match.winner_id}, sending final results`);
                    
                    // トーナメントを終了状態に設定
                    await this.finishTournament(tournamentId, match.winner_id);
                }
            }
        } else if (tournament.status === "finished") {
            // 既に終了している場合は、結果を再送信
            console.log(`[TournamentGameManager] Tournament already finished, re-broadcasting results`);
            await this.broadcastTournamentStatus(tournamentId);
        }
    }
    
    // ルームからTournamentエンティティを作成
    private async createTournamentFromRoom(room: any, shuffledParticipants: any[]): Promise<Tournament> {
        // DBに保存
        const participantIds = shuffledParticipants.map(p => p.user_id);
        console.log(`[TournamentGameManager] Creating tournament with room_id=${room.room_id}, participants:`, participantIds);
        console.log(`[TournamentGameManager] Room object:`, JSON.stringify(room, null, 2));
        
        const createdTournament = await this.tournamentRepository.create(room.room_id, participantIds);
        
        if (!createdTournament) {
            throw new Error(`Failed to create tournament for room ${room.room_id}`);
        }
        
        console.log(`[TournamentGameManager] Created tournament ${createdTournament.tournament_id} with room_id=${createdTournament.room_id}, participants: ${shuffledParticipants.length}`);
        console.log(`[TournamentGameManager] Tournament object:`, JSON.stringify(createdTournament, null, 2));
        return createdTournament;
    }
    
    public async startTournament(tournamentId: number): Promise<Result<void, Error>> {
        const tournament = await this.tournamentRepository.findById(0, tournamentId);
        if (!tournament) {
            return err(new Error(`Tournament ${tournamentId} not found`));
        }

        // 同じroom_idを持つ古いトーナメントをクリーンアップ
        this.cleanupTournamentsForRoom(tournament.room_id);
        
        console.log(`[TournamentGameManager] Adding tournament ${tournamentId} with room_id=${tournament.room_id} to activeTournaments (startTournament API method)`);
        if (this.activeTournaments.has(tournamentId)) {
            console.error(`[TournamentGameManager] ERROR: Tournament ${tournamentId} already exists in activeTournaments!`);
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
        console.log(`[TournamentGameManager] Starting first match ${firstMatch.match_id}: ${firstMatch.participant_ids.join(' vs ')}`);
        console.log(`[TournamentGameManager] Total initial matches created: ${initialMatches.length}`);
        await this.startNextMatch(tournamentId, firstMatch);

        return ok(undefined);
    }

    public async handleMatchEnd(tournamentId: number, match: Match): Promise<void> {
        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.error(`Tournament ${tournamentId} not found in active tournaments`);
            return;
        }

        // マッチは既にGameServiceで終了済み
        this.currentMatches.delete(tournamentId);

        // マッチ結果をブロードキャスト
        await this.broadcastMatchEnd(tournamentId, match);

        // 小さな遅延を追加してデータベース更新の完了を確保
        await new Promise(resolve => setTimeout(resolve, 100));

        // マッチ終了後にブラケット状態を更新
        await this.broadcastTournamentBracket(tournamentId);

        // 次のマッチを決定
        console.log(`[TournamentGameManager] Finding next match after match ${match.match_id} completion`);
        console.log(`[TournamentGameManager] Current matches before findNextMatch:`, Array.from(this.currentMatches.entries()).map(([id, match]) => `${id}:${match.match_id}:${match.status}`));
        
        const nextMatchResult = await this.tournamentService.findNextMatch(tournamentId, match);
        
        if (nextMatchResult.isErr()) {
            console.error(`[TournamentGameManager] Error finding next match:`, nextMatchResult.error);
            return;
        }

        const nextStep = nextMatchResult.value;
        console.log(`[TournamentGameManager] Next step determined:`, JSON.stringify(nextStep, null, 2));

        switch (nextStep.type) {
            case "TOURNAMENT_FINISHED":
                console.log(`[TournamentGameManager] Tournament finished, winner: ${nextStep.winnerId}`);
                await this.finishTournament(tournamentId, nextStep.winnerId);
                break;
            case "MATCH_START": {
                console.log(`[TournamentGameManager] Starting next match:`, nextStep);
                const setupResult = await this.tournamentService.setupNextMatch(
                    tournamentId,
                    match,
                    nextStep
                );
                if (setupResult.isOk()) {
                    console.log(`[TournamentGameManager] Next match setup successful, starting match`);
                    await this.startNextMatch(tournamentId, setupResult.value);
                } else {
                    console.error(`[TournamentGameManager] Failed to setup next match:`, setupResult.error);
                }
                break;
            }
            case "WAITING_OPPONENT":
                console.log(`[TournamentGameManager] Waiting for opponent match to finish`);
                
                // 現在のマッチがない = 前のマッチが終了している
                if (!this.currentMatches.has(tournamentId)) {
                    console.log(`[TournamentGameManager] No current match, looking for next pending match to start`);
                    const nextUnstartedMatch = await this.findNextUnstartedMatch(tournamentId);
                    if (nextUnstartedMatch) {
                        console.log(`[TournamentGameManager] Found next unstarted match ${nextUnstartedMatch.match_id}, starting it`);
                        await this.startNextMatch(tournamentId, nextUnstartedMatch);
                    } else {
                        console.log(`[TournamentGameManager] No more unstarted matches found, all first round completed`);
                        // 第1ラウンド完了 → 決勝戦のマッチ作成は MATCH_START で処理される
                        await this.broadcastTournamentStatus(tournamentId);
                        await this.broadcastTournamentBracket(tournamentId);
                    }
                } else {
                    console.log(`[TournamentGameManager] Current match exists, truly waiting for opponent`);
                    await this.broadcastTournamentStatus(tournamentId);
                    await this.broadcastTournamentBracket(tournamentId);
                }
                break;
            default:
                console.error(`[TournamentGameManager] Unknown next step type:`, nextStep);
        }
    }

    private async startNextMatch(tournamentId: number, match: Match): Promise<void> {
        console.log(`[TournamentGameManager] startNextMatch called - tournamentId: ${tournamentId}, matchId: ${match.match_id}`);
        this.currentMatches.set(tournamentId, match);
        console.log(`[TournamentGameManager] Set current match for tournament ${tournamentId}: match ${match.match_id}`);

        console.log(`[TournamentGameManager] Starting match ${match.match_id}: ${match.participant_ids.join(' vs ')}`);

        // マッチ参加者をready=falseで初期化
        for (const participantId of match.participant_ids) {
            await this.matchRepository.setMatchParticipantReady(match.match_id, participantId, false);
        }

        // トーナメント状態を更新（現在のマッチ情報を含む）
        await this.broadcastTournamentStatus(tournamentId);
        
        // ブラケット状態も更新
        await this.broadcastTournamentBracket(tournamentId);

        // 対戦者にマッチ開始を通知
        const tournament = this.activeTournaments.get(tournamentId);
        if (tournament) {
            const matchStartMessage = JSON.stringify({
                type: "tournament.match.start",
                data: {
                    tournament_id: tournamentId.toString(),
                    match_id: match.match_id.toString(),
                    player1_id: match.participant_ids[0].toString(),
                    player2_id: match.participant_ids[1].toString(),
                    round_number: Math.ceil(Math.log2(tournament.participant_ids.length))
                }
            });

            // 対戦者のみに送信
            for (const participantId of match.participant_ids) {
                this.wsService.sendMessageToUser(participantId, matchStartMessage);
            }
        }

        console.log(`[TournamentGameManager] Match ${match.match_id} ready for players to ready up`);
    }

    private async actuallyStartMatch(tournamentId: number, match: Match): Promise<void> {
        console.log(`[TournamentGameManager] actuallyStartMatch called for match ${match.match_id}, tournament ${tournamentId}`);
        
        try {
            // ゲーム設定を取得
            console.log(`[TournamentGameManager] Getting game settings for room ${match.room_id}`);
            const gameSettings = await this.gameSettingsRepository.findByRoomId(match.room_id);
            const gameSetting = new GameSetting(gameSettings?.ball_speed || 10);
            console.log(`[TournamentGameManager] Game setting created with ball speed: ${gameSetting.ball_speed}`);

            // ゲームを開始 (トーナメント専用のGameServiceを直接作成)
            console.log(`[TournamentGameManager] Getting players for match ${match.match_id}:`, match.participant_ids);
            const players = await Promise.all(
                match.participant_ids.map((id) => this.userRepository.findById(id))
            );
            const validPlayers = players.filter((p): p is User => p !== null);
            console.log(`[TournamentGameManager] Found ${validPlayers.length}/${match.participant_ids.length} valid players`);
            
            if (validPlayers.length !== match.participant_ids.length) {
                console.error(`[TournamentGameManager] Player validation failed: expected ${match.participant_ids.length}, got ${validPlayers.length}`);
                throw new Error("Some players not found");
            }

            // Use GameManager to start the game with tournament callback
            const tournamentCallback = async (finishedMatch?: Match) => {
                console.log(`[TournamentGameManager] Game ended for tournament ${tournamentId}, calling endGame and onTournamentMatchEnd`);
                // Clean up active game first
                this.gameManager.endGame(match.room_id);
                await this.onTournamentMatchEnd(tournamentId, finishedMatch || match);
            };

            // Tournament broadcaster function - sends messages to all tournament participants
            const tournamentBroadcaster = (message: string) => {
                const tournament = this.activeTournaments.get(tournamentId);
                if (tournament) {
                    console.log(`[TournamentGameManager] Broadcasting to tournament ${tournamentId} participants:`, tournament.participant_ids);
                    for (const participantId of tournament.participant_ids) {
                        const sent = this.wsService.sendMessageToUser(participantId, message);
                        console.log(`[TournamentGameManager] Sent message to user ${participantId}: ${sent}`);
                    }
                } else {
                    console.log(`[TournamentGameManager] Tournament ${tournamentId} not found in activeTournaments for broadcasting`);
                }
            };

            console.log(`[TournamentGameManager] About to call gameManager.startNewGame for match ${match.match_id}`);
            await this.gameManager.startNewGame(match, gameSetting, tournamentCallback, tournamentBroadcaster);
            console.log(`[TournamentGameManager] gameManager.startNewGame completed for match ${match.match_id}`);

            const currentTournament = this.activeTournaments.get(tournamentId);
            if (currentTournament) {
                console.log(`[TournamentGameManager] Tournament match started for ${currentTournament.participant_ids.length} participants`);
            }

            console.log(`[TournamentGameManager] Actually started match ${match.match_id} for tournament ${tournamentId}`);
        } catch (error) {
            console.error(`[TournamentGameManager] Error in actuallyStartMatch for match ${match.match_id}:`, error);
            throw error;
        }
    }

    private async findNextUnstartedMatch(tournamentId: number): Promise<Match | null> {
        console.log(`[TournamentGameManager] Finding next unstarted match for tournament ${tournamentId}`);
        
        try {
            // TournamentServiceを使って未開始のマッチを検索
            const findResult = await this.tournamentService.findPendingMatches(tournamentId);
            if (findResult.isErr()) {
                console.error(`[TournamentGameManager] Error finding pending matches:`, findResult.error);
                return null;
            }
            
            const pendingMatches = findResult.value;
            console.log(`[TournamentGameManager] Found ${pendingMatches.length} pending matches:`, pendingMatches.map(m => `${m.match_id}:${m.status}`));
            
            // 最初の未開始マッチを返す
            return pendingMatches.length > 0 ? pendingMatches[0] : null;
        } catch (error) {
            console.error(`[TournamentGameManager] Error finding unstarted match:`, error);
            return null;
        }
    }

    private async finishTournament(tournamentId: number, winnerId: number): Promise<void> {
        console.log(`[TournamentGameManager] finishTournament called: tournamentId=${tournamentId}, winnerId=${winnerId}`);
        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.error(`[TournamentGameManager] Tournament ${tournamentId} not found for finish`);
            return;
        }

        console.log(`[TournamentGameManager] Calling tournamentService.finishTournament...`);
        console.log(`[TournamentGameManager] Tournament BEFORE finish call: status=${tournament.status}, winner_id=${tournament.winner_id}`);
        
        // Use the in-memory tournament object instead of fetching from database
        // to ensure we have the correct "in_progress" status
        console.log(`[TournamentGameManager] Using in-memory tournament object for finish operation`);
        const winner = await this.userRepository.findById(winnerId);
        if (!winner) {
            console.error(`[TournamentGameManager] Winner user not found - winnerId: ${winnerId}`);
            return;
        }
        
        console.log(`[TournamentGameManager] Calling tournament.finish(winner) directly on in-memory object...`);
        const finishSuccess = tournament.finish(winner);
        console.log(`[TournamentGameManager] Tournament.finish() returned: ${finishSuccess}`);
        
        if (!finishSuccess) {
            console.error(`[TournamentGameManager] Failed to finish tournament ${tournamentId}`);
            return;
        }
        
        // Update the tournament in database
        console.log(`[TournamentGameManager] Updating tournament in database...`);
        await this.tournamentRepository.update(tournament);
        console.log(`[TournamentGameManager] Tournament updated in database`);
        
        console.log(`[TournamentGameManager] Tournament AFTER finish call: status=${tournament.status}, winner_id=${tournament.winner_id}`);
        console.log(`[TournamentGameManager] Tournament finished successfully: status=${tournament.status}, winner_id=${tournament.winner_id}`);
        console.log(`[TournamentGameManager] Updating tournament ${tournamentId} with room_id=${tournament.room_id} in activeTournaments (finishTournament method)`);
        this.activeTournaments.set(tournamentId, tournament);
        
        await this.broadcastTournamentStatus(tournamentId);
        
        // Send dedicated tournament results event to ensure all participants get the results
        await this.broadcastTournamentResults(tournamentId);
        
        console.log(`[TournamentGameManager] Tournament ${tournamentId} finished with winner ${winnerId}. Delaying cleanup to allow clients to receive final status.`);
        
        // 最終ステータスをクライアントが受信する時間を与えてからクリーンアップ
        setTimeout(() => {
            this.cleanupTournament(tournamentId);
            console.log(`[TournamentGameManager] Cleaned up tournament ${tournamentId} after delay`);
        }, 3000); // 3秒後にクリーンアップ
    }

    private async onTournamentMatchEnd(tournamentId: number, match: Match): Promise<void> {
        console.log(`[TournamentGameManager] onTournamentMatchEnd called - tournamentId=${tournamentId}, matchId=${match.match_id}, winnerId=${match.winner_id}`);
        console.log(`[TournamentGameManager] Tournament match ended: tournamentId=${tournamentId}, matchId=${match.match_id}`);
        await this.handleMatchEnd(tournamentId, match);
        console.log(`[TournamentGameManager] handleMatchEnd completed for tournament ${tournamentId}`);
    }

    public handlePlayerInput(tournamentId: number, input: PlayerInput): void {
        console.log(`[TournamentGameManager] handlePlayerInput called - tournamentId: ${tournamentId}`);
        console.log(`[TournamentGameManager] Current matches:`, Array.from(this.currentMatches.entries()).map(([id, match]) => `${id}:${match.match_id}`));
        
        const match = this.currentMatches.get(tournamentId);
        if (match) {
            // プレイヤーが参加している進行中のマッチを見つける
            const playerMatch = match.participant_ids.includes(input.playerId) ? match : null;
            if (playerMatch) {
                console.log(`[TournamentGameManager] Found player match ${playerMatch.match_id}, forwarding input to GameManager for room ${playerMatch.room_id}`);
                this.gameManager.handlePlayerInput(playerMatch.room_id, input);
            } else {
                console.warn(`[TournamentGameManager] Player ${input.playerId} not found in current match for tournament ${tournamentId}`);
            }
        } else {
            console.warn(`[TournamentGameManager] No current matches found for tournament ${tournamentId}`);
        }
    }

    public async handlePlayerSurrender(tournamentId: number, userId: number): Promise<void> {
        console.log(`[TournamentGameManager] handlePlayerSurrender called - tournamentId: ${tournamentId}, userId: ${userId}`);
        console.log(`[TournamentGameManager] Current matches for surrender:`, Array.from(this.currentMatches.entries()).map(([id, match]) => `${id}:${match.match_id}`));
        
        const match = this.currentMatches.get(tournamentId);
        if (match) {
            // ユーザーが参加している進行中のマッチを見つける
            const playerMatch = match.participant_ids.includes(userId) ? match : null;
            if (playerMatch) {
                console.log(`[TournamentGameManager] Found player match ${playerMatch.match_id} for surrender, forwarding to GameManager for room ${playerMatch.room_id}`);
                await this.gameManager.handleSurrender(playerMatch.room_id, userId);
            } else {
                console.warn(`[TournamentGameManager] User ${userId} not found in current match for surrender in tournament ${tournamentId}`);
            }
        } else {
            console.warn(`[TournamentGameManager] No current match found for surrender in tournament ${tournamentId}`);
        }
    }

    // Helper method to find tournament by actual room ID (not roomMatchingId)
    private findTournamentByActualRoomId(actualRoomId: number): number | null {
        console.log(`[TournamentGameManager] findTournamentByActualRoomId called for actualRoomId: ${actualRoomId}`);
        console.log(`[TournamentGameManager] Active tournaments mapping:`, Array.from(this.activeTournaments.entries()).map(([id, t]) => `${id}:actualRoomId=${t.room_id}`));
        
        // まず roomToTournament マッピングを使用（これが最も信頼できる）
        const tournamentIdFromMapping = this.roomToTournament.get(actualRoomId);
        if (tournamentIdFromMapping && this.activeTournaments.has(tournamentIdFromMapping)) {
            console.log(`[TournamentGameManager] Using roomToTournament mapping: room ${actualRoomId} -> tournament ${tournamentIdFromMapping}`);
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
                    created_at: tournament.created_at
                });
            }
        }
        
        if (tournamentsWithSameRoomId.length > 1) {
            console.error(`[TournamentGameManager] DATA INTEGRITY ERROR: Multiple tournaments found with same room_id=${actualRoomId}:`);
            console.error(JSON.stringify(tournamentsWithSameRoomId, null, 2));
            
            // 現在進行中のマッチを持つトーナメントを優先
            for (const tournament of tournamentsWithSameRoomId) {
                if (this.currentMatches.has(tournament.tournamentId)) {
                    console.log(`[TournamentGameManager] Selecting tournament ${tournament.tournamentId} because it has active match`);
                    return tournament.tournamentId;
                }
            }
            
            // フォールバック: 最新のトーナメントを選択
            const latestTournament = tournamentsWithSameRoomId.sort((a, b) => 
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
            console.log(`[TournamentGameManager] Fallback: selecting latest tournament ${latestTournament.tournamentId}`);
            return latestTournament.tournamentId;
        }
        
        // 単一のトーナメントが見つかった場合
        for (const [tournamentId, tournament] of this.activeTournaments.entries()) {
            if (tournament.room_id === actualRoomId) {
                console.log(`[TournamentGameManager] Found single tournament ${tournamentId} for actualRoomId ${actualRoomId}`);
                return tournamentId;
            }
        }
        
        console.warn(`[TournamentGameManager] No tournament found for actualRoomId ${actualRoomId}`);
        return null;
    }

    // WebSocket handlers - these receive roomMatchingId from client
    public async handlePlayerInputByRoomMatchingId(roomMatchingId: number, input: PlayerInput): Promise<void> {
        console.log(`[TournamentGameManager] *** TOURNAMENT KEY INPUT *** handlePlayerInputByRoomMatchingId called - roomMatchingId: ${roomMatchingId}, player: ${input.playerId}, key: ${input.keycode}, type: ${input.type}`);
        
        // roomMatchingIdから実際のroomを取得
        const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
        if (!room) {
            console.error(`[TournamentGameManager] *** ERROR *** Room not found for roomMatchingId ${roomMatchingId}`);
            return;
        }
        
        const actualRoomId = room.room_id;
        console.log(`[TournamentGameManager] Found actual roomId ${actualRoomId} for roomMatchingId ${roomMatchingId}`);
        
        const tournamentId = this.findTournamentByActualRoomId(actualRoomId);
        if (tournamentId !== null) {
            const tournament = this.activeTournaments.get(tournamentId);
            console.log(`[TournamentGameManager] Tournament ${tournamentId} status: ${tournament?.status}`);
            console.log(`[TournamentGameManager] *** FORWARDING INPUT *** to tournament ${tournamentId}`);
            this.handlePlayerInput(tournamentId, input);
        } else {
            console.error(`[TournamentGameManager] *** ERROR *** No active tournament found for actualRoomId ${actualRoomId} (roomMatchingId: ${roomMatchingId})`);
            console.log(`[TournamentGameManager] Active tournaments:`, Array.from(this.activeTournaments.entries()).map(([id, t]) => `${id}:actualRoomId=${t.room_id}:${t.status}`));
        }
    }

    public async handlePlayerSurrenderByRoomMatchingId(roomMatchingId: number, userId: number): Promise<void> {
        console.log(`[TournamentGameManager] handlePlayerSurrenderByRoomMatchingId called - roomMatchingId: ${roomMatchingId}, userId: ${userId}`);
        
        // roomMatchingIdから実際のroomを取得
        const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
        if (!room) {
            console.warn(`[TournamentGameManager] Room not found for roomMatchingId ${roomMatchingId}`);
            return;
        }
        
        const actualRoomId = room.room_id;
        console.log(`[TournamentGameManager] Found actual roomId ${actualRoomId} for roomMatchingId ${roomMatchingId}`);
        
        const tournamentId = this.findTournamentByActualRoomId(actualRoomId);
        if (tournamentId !== null) {
            console.log(`[TournamentGameManager] Forwarding surrender to tournament ${tournamentId}`);
            await this.handlePlayerSurrender(tournamentId, userId);
        } else {
            console.warn(`[TournamentGameManager] No active tournament found for actualRoomId ${actualRoomId} (roomMatchingId: ${roomMatchingId})`);
            console.log(`[TournamentGameManager] Active tournaments:`, Array.from(this.activeTournaments.entries()).map(([id, t]) => `${id}:actualRoomId=${t.room_id}`));
        }
    }


    public async handlePlayerDisconnect(tournamentId: number, userId: number): Promise<void> {
        const match = this.currentMatches.get(tournamentId);
        if (match) {
            await this.gameManager.handleDisconnect(match.room_id, userId);
        }
    }

    private cleanupTournamentsForRoom(roomId: number): void {
        console.log(`[TournamentGameManager] Cleaning up old tournaments for room_id=${roomId}`);
        const tournamentsToCleanup: number[] = [];
        
        // 同じroom_idを持つ全てのトーナメントを見つける
        for (const [tournamentId, tournament] of this.activeTournaments.entries()) {
            if (tournament.room_id === roomId) {
                console.log(`[TournamentGameManager] Found old tournament ${tournamentId} with same room_id=${roomId}, status=${tournament.status}`);
                tournamentsToCleanup.push(tournamentId);
            }
        }
        
        // 見つかったトーナメントをクリーンアップ
        for (const tournamentId of tournamentsToCleanup) {
            console.log(`[TournamentGameManager] Cleaning up old tournament ${tournamentId}`);
            this.cleanupTournament(tournamentId);
        }
    }

    private cleanupTournament(tournamentId: number): void {
        const tournament = this.activeTournaments.get(tournamentId);
        if (tournament) {
            this.roomToTournament.delete(tournament.room_id);
            console.log(`[TournamentGameManager] Deleted roomToTournament mapping for room_id=${tournament.room_id}`);
        }
        this.activeTournaments.delete(tournamentId);
        this.currentMatches.delete(tournamentId);
        console.log(`[TournamentGameManager] Cleaned up tournament ${tournamentId} from all maps`);
    }

    // 途中離脱によるトーナメント強制終了
    public async terminateTournamentDueToDisconnection(roomId: number, disconnectedUserId: number): Promise<boolean> {
        console.log(`[TournamentGameManager] Attempting to terminate tournament for room ${roomId} due to disconnection of user ${disconnectedUserId}`);
        
        const tournamentId = this.roomToTournament.get(roomId);
        if (!tournamentId) {
            console.log(`[TournamentGameManager] No tournament found for room ${roomId}, not a tournament room`);
            return false;
        }

        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.log(`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`);
            return false;
        }

        // トーナメントが進行中またはready状態の場合のみ強制終了
        if (tournament.status !== "in_progress" && tournament.status !== "waiting") {
            console.log(`[TournamentGameManager] Tournament ${tournamentId} status is ${tournament.status}, not terminating`);
            return false;
        }

        console.log(`[TournamentGameManager] Force terminating tournament ${tournamentId} due to user ${disconnectedUserId} disconnection`);

        // 現在進行中のマッチがあれば停止
        const currentMatch = this.currentMatches.get(tournamentId);
        if (currentMatch) {
            console.log(`[TournamentGameManager] Stopping current match ${currentMatch.match_id} for tournament ${tournamentId}`);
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
            
            // トーナメント終了をブロードキャスト
            await this.broadcastTournamentTermination(tournamentId, disconnectedUserId);
            
            // クリーンアップ
            this.cleanupTournament(tournamentId);
            
            console.log(`[TournamentGameManager] Successfully terminated tournament ${tournamentId}`);
            return true;
        } catch (error) {
            console.error(`[TournamentGameManager] Error terminating tournament ${tournamentId}:`, error);
            return false;
        }
    }

    // トーナメント強制終了通知
    private async broadcastTournamentTermination(tournamentId: number, disconnectedUserId: number): Promise<void> {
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
                message: "Tournament has been terminated due to a player disconnection."
            }
        };

        // 全ての参加者に通知
        for (const participant of tournament.participant_ids) {
            this.wsService.sendMessageToUser(participant, JSON.stringify(terminationMessage));
        }

        console.log(`[TournamentGameManager] Broadcasted tournament termination for tournament ${tournamentId}`);
    }

    public getActiveMapSizes(): { activeTournaments: number, currentMatches: number, roomToTournament: number } {
        return {
            activeTournaments: this.activeTournaments.size,
            currentMatches: this.currentMatches.size,
            roomToTournament: this.roomToTournament.size
        };
    }

    public logMapStates(): void {
        console.log(`[TournamentGameManager] Map sizes:`, this.getActiveMapSizes());
        console.log(`[TournamentGameManager] activeTournaments:`, Array.from(this.activeTournaments.entries()).map(([id, t]) => `${id}:room_id=${t.room_id}`));
        console.log(`[TournamentGameManager] currentMatches:`, Array.from(this.currentMatches.entries()).map(([id, m]) => `${id}:match_id=${m.match_id}`));
        console.log(`[TournamentGameManager] roomToTournament:`, Object.fromEntries(this.roomToTournament));
    }

    // Public method to get tournament status data (for state restoration)
    public async getTournamentStatus(roomId: number): Promise<TournamentStatusData | null> {
        const tournamentId = this.roomToTournament.get(roomId);
        if (!tournamentId) {
            console.log(`[TournamentGameManager] No tournament found for room ${roomId}`);
            return null;
        }

        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.warn(`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`);
            return null;
        }

        return await this.buildTournamentStatusData(tournamentId, tournament);
    }

    private async buildTournamentStatusData(tournamentId: number, tournament: Tournament): Promise<TournamentStatusData> {
        console.log(`[TournamentGameManager] Building tournament status data for tournament ${tournamentId}`);
        console.log(`[TournamentGameManager] Tournament object details: status=${tournament.status}, winner_id=${tournament.winner_id}, participant_ids=${tournament.participant_ids}`);

        const currentMatch = this.currentMatches.get(tournamentId);
        
        // 現在のマッチ情報を取得
        let currentMatchInfo: TournamentMatchInfo | null = null;
        if (currentMatch) {
            const tournamentMatchData = await this.tournamentRepository.findTournamentMatchByMatchId(currentMatch.match_id);
            if (tournamentMatchData) {
                currentMatchInfo = await this.buildMatchInfo(tournamentMatchData, currentMatch);
            }
        }

        const totalRounds = Math.ceil(Math.log2(tournament.participant_ids.length));
        // トーナメント完了時は最終ラウンドを表示、進行中は現在のマッチのラウンド
        const currentRound = tournament.status === "finished" ? totalRounds : (currentMatchInfo?.round_number || 1);

        // 勝者情報を取得
        let winner: TournamentPlayer | null = null;
        if (tournament.winner_id) {
            const winnerUser = await this.userRepository.findById(tournament.winner_id);
            if (winnerUser) {
                winner = {
                    id: winnerUser.user_id.toString(),
                    name: winnerUser.name,
                    ready: true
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
            winner: winner
        };

        return statusData;
    }

    private async broadcastTournamentStatus(tournamentId: number): Promise<void> {
        console.log(`[TournamentGameManager] Broadcasting tournament status for tournament ${tournamentId}`);
        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.warn(`[TournamentGameManager] Tournament ${tournamentId} not found in active tournaments`);
            return;
        }
        
        // Use the shared status building logic
        const statusData = await this.buildTournamentStatusData(tournamentId, tournament);

        const message = JSON.stringify({
            type: "tournament.status",
            data: statusData
        });

        console.log(`[TournamentGameManager] Sending tournament.status to participants:`, tournament.participant_ids);
        console.log(`[TournamentGameManager] Tournament status data:`, JSON.stringify(statusData, null, 2));
        console.log(`[TournamentGameManager] Checking WS connections for participants:`, tournament.participant_ids);

        // 全参加者にブロードキャスト
        for (const participantId of tournament.participant_ids) {
            const sent = this.wsService.sendMessageToUser(participantId, message);
            console.log(`[TournamentGameManager] Sent tournament.status to user ${participantId}: ${sent}`);
            if (!sent) {
                console.error(`[TournamentGameManager] Failed to send tournament.status to user ${participantId}`);
            }
        }
        
        // 特に"finished"状態の場合は詳細ログを出力
        if (statusData.status === "finished") {
            console.log(`[TournamentGameManager] *** TOURNAMENT FINISHED - Broadcasting final status ***`);
            console.log(`[TournamentGameManager] Winner: ${statusData.winner?.name} (ID: ${statusData.winner?.id})`);
            console.log(`[TournamentGameManager] Message sent to ${tournament.participant_ids.length} participants`);
        }
    }

    private async broadcastTournamentBracket(tournamentId: number): Promise<void> {
        console.log(`[TournamentGameManager] Broadcasting tournament bracket for tournament ${tournamentId}`);
        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) {
            console.warn(`[TournamentGameManager] Tournament ${tournamentId} not found for bracket broadcast`);
            return;
        }

        const tournamentMatches = await this.tournamentRepository.findTournamentMatchesByTournamentId(tournamentId);
        console.log(`[TournamentGameManager] Found ${tournamentMatches.length} tournament matches for bracket`);
        
        const rounds: { round_number: number; matches: TournamentMatchInfo[] }[] = [];

        // ラウンドごとにグループ化
        const roundMap = new Map<number, TournamentMatchInfo[]>();
        
        for (const tmatch of tournamentMatches) {
            const match = await this.matchRepository.findById(tmatch.match_id);
            if (!match) {
                console.warn(`[TournamentGameManager] Match ${tmatch.match_id} not found in database`);
                continue;
            }
            console.log(`[TournamentGameManager] Match ${match.match_id} status: ${match.status}, winner: ${match.winner_id}`);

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

        const bracketData: TournamentBracketData = {
            tournament_id: tournamentId.toString(),
            rounds
        };

        const message = JSON.stringify({
            type: "tournament.bracket",
            data: bracketData
        });

        console.log(`[TournamentGameManager] Sending tournament.bracket to participants:`, tournament.participant_ids);
        console.log(`[TournamentGameManager] Bracket data:`, bracketData);

        // 全参加者にブロードキャスト
        for (const participantId of tournament.participant_ids) {
            const sent = this.wsService.sendMessageToUser(participantId, message);
            console.log(`[TournamentGameManager] Sent tournament.bracket to user ${participantId}: ${sent}`);
        }
    }

    private async broadcastMatchStart(tournamentId: number, match: Match): Promise<void> {
        const tournament = this.activeTournaments.get(tournamentId);
        if (!tournament) return;

        const tournamentMatchData = await this.tournamentRepository.findTournamentMatchByMatchId(match.match_id);
        if (!tournamentMatchData) return;

        const matchInfo = await this.buildMatchInfo(tournamentMatchData, match);
        
        const matchStartData: TournamentMatchStartData = {
            tournament_id: tournamentId.toString(),
            match_id: match.match_id.toString(),
            player1_id: match.participant_ids[0].toString(),
            player2_id: match.participant_ids[1].toString(),
            round_number: Math.ceil(Math.log2(tournament.participant_ids.length))
        };

        const tournamentMessage = JSON.stringify({
            type: "tournament.match.start",
            data: matchStartData
        });

        // 全参加者にトーナメント情報をブロードキャスト
        for (const participantId of tournament.participant_ids) {
            this.wsService.sendMessageToUser(participantId, tournamentMessage);
        }

        // TournamentRender component用のgame.renderデータも送信
        const players = await Promise.all(
            match.participant_ids.map(async (id) => {
                const user = await this.userRepository.findById(id);
                return user ? {
                    id: user.user_id.toString(),
                    name: user.name,
                    x: 250, // デフォルト位置
                    y: id === match.participant_ids[0] ? 15 : 785, // 上下に配置
                    score: 0
                } : null;
            })
        );
        
        const validPlayers = players.filter(p => p !== null);

        if (validPlayers.length === 2) {
            const gameRenderData = {
                ball: {
                    pos: { x: 300, y: 400 },
                    direction: { x: 1, y: 0 }
                },
                players: validPlayers
            };

            const gameRenderMessage = JSON.stringify({
                type: "game.render",
                data: gameRenderData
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

        // REMOVED: tournament.match.end broadcast
        // The GameService already sends game.end with correct scores
        // This was causing duplicate events with incorrect (0-0) scores from database
        
        console.log(`[TournamentGameManager] Match end processing completed for tournament ${tournamentId}, match ${match.match_id}`);
        console.log(`[TournamentGameManager] Note: game.end event is handled by GameService with correct scores`);
    }

    private async buildMatchInfo(tournamentMatch: TournamentMatch, match: Match): Promise<TournamentMatchInfo> {
        const player1User = match.participant_ids.length > 0 ? await this.userRepository.findById(match.participant_ids[0]) : null;
        const player2User = match.participant_ids.length > 1 ? await this.userRepository.findById(match.participant_ids[1]) : null;
        
        // 実際のready状態を取得
        const readyStates = await this.matchRepository.getMatchParticipantReadyStates(match.match_id);
        
        const player1: TournamentPlayer | null = player1User ? {
            id: player1User.user_id.toString(),
            name: player1User.name,
            ready: readyStates.get(player1User.user_id) || false
        } : null;

        const player2: TournamentPlayer | null = player2User ? {
            id: player2User.user_id.toString(),
            name: player2User.name,
            ready: readyStates.get(player2User.user_id) || false
        } : null;

        return {
            match_id: match.match_id.toString(),
            round_number: tournamentMatch.round_number,
            match_order_in_round: tournamentMatch.match_order_in_round,
            player1,
            player2,
            winner_id: match.winner_id?.toString() || null,
            status: match.status,
            is_bye: tournamentMatch.is_bye
        };
    }

    public async setPlayerReady(roomMatchingId: number, userId: number): Promise<void> {
        console.log(`[TournamentGameManager] setPlayerReady called for user ${userId} in roomMatchingId ${roomMatchingId}`);
        
        // roomMatchingIdから実際のroomを取得
        const room = await this.roomRepository.findByMatchingId(roomMatchingId, "tournament");
        if (!room) {
            console.log(`[TournamentGameManager] Room not found for roomMatchingId ${roomMatchingId}`);
            return;
        }
        
        // roomIdからtournamentIdを取得
        console.log(`[TournamentGameManager] Looking for tournament for roomId ${room.room_id}`);
        console.log(`[TournamentGameManager] Current roomToTournament mappings:`, Object.fromEntries(this.roomToTournament));
        const tournamentId = this.roomToTournament.get(room.room_id);
        if (!tournamentId) {
            console.log(`[TournamentGameManager] No tournament found for roomId ${room.room_id}`);
            return;
        }
        console.log(`[TournamentGameManager] Found tournament ${tournamentId} for roomId ${room.room_id}`);

        // 現在のマッチを取得
        const currentMatch = this.currentMatches.get(tournamentId);
        console.log(`[TournamentGameManager] Current match for tournament ${tournamentId}:`, currentMatch);
        console.log(`[TournamentGameManager] All currentMatches:`, Object.fromEntries(this.currentMatches));
        if (!currentMatch) {
            console.log(`[TournamentGameManager] No current match in tournament ${tournamentId}`);
            return;
        }

        const currentMatchId = currentMatch.match_id;

        console.log(`[TournamentGameManager] Setting player ${userId} ready for match ${currentMatchId}`);
        
        // プレイヤーをready状態に設定
        const success = await this.matchRepository.setMatchParticipantReady(currentMatchId, userId, true);
        if (!success) {
            console.log(`[TournamentGameManager] Failed to set player ${userId} ready for match ${currentMatchId}`);
            return;
        }

        // 両方のプレイヤーがready状態かチェック
        const readyStates = await this.matchRepository.getMatchParticipantReadyStates(currentMatchId);
        console.log(`[TournamentGameManager] Ready states for match ${currentMatchId}:`, Object.fromEntries(readyStates));

        // すべてのプレイヤーがreadyかチェック
        const allReady = Array.from(readyStates.values()).every(isReady => isReady === true);
        console.log(`[TournamentGameManager] All players ready: ${allReady}`);

        // 両方ready状態なら試合開始
        if (allReady && readyStates.size >= 2) {
            console.log(`[TournamentGameManager] All players ready, starting game for match ${currentMatchId}`);
            await this.startGameForCurrentMatch(room.room_id, currentMatchId);
        }

        // トーナメント状況をブロードキャスト
        await this.broadcastTournamentStatus(tournamentId);
        await this.broadcastTournamentBracket(tournamentId);
    }

    private async startGameForCurrentMatch(roomId: number, matchId: number): Promise<void> {
        console.log(`[TournamentGameManager] Starting game for match ${matchId} in room ${roomId}`);
        
        // マッチ情報を取得
        const match = await this.matchRepository.findById(matchId);
        if (!match) {
            console.log(`[TournamentGameManager] Match ${matchId} not found`);
            return;
        }

        // roomIdからtournamentIdを取得
        const tournamentId = this.roomToTournament.get(roomId);
        if (!tournamentId) {
            console.log(`[TournamentGameManager] No tournament found for room ${roomId}`);
            return;
        }

        // トーナメント用のゲーム開始を呼び出し
        await this.actuallyStartMatch(tournamentId, match);
        console.log(`[TournamentGameManager] Tournament game started for match ${matchId}`);
    }

    private async broadcastRoomStatus(roomId: number): Promise<void> {
        const room = await this.roomRepository.findByRoomId(roomId);
        if (!room) return;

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
                    ballSpeed: 5,
                },
            },
        };

        // room内の全参加者にブロードキャスト
        for (const participant of room.participants) {
            this.wsService.sendMessageToUser(participant.user_id, JSON.stringify(roomStatusMessage));
        }
    }


    private async broadcastTournamentResults(tournamentId: number): Promise<void> {
        console.log(`[TournamentGameManager] Broadcasting tournament results for tournament ${tournamentId}`);
        
        const tournament = this.activeTournaments.get(tournamentId);
        console.log(`[TournamentGameManager] Tournament found in activeTournaments: ${!!tournament}`);
        if (tournament) {
            console.log(`[TournamentGameManager] Tournament status: ${tournament.status}, winner_id: ${tournament.winner_id}`);
        }
        if (!tournament || tournament.status !== "finished") {
            console.log(`[TournamentGameManager] Tournament ${tournamentId} not found or not finished, skipping results broadcast`);
            console.log(`[TournamentGameManager] Tournament status check: tournament exists=${!!tournament}, status=${tournament?.status}`);
            return;
        }

        // Build tournament status data (inline logic from broadcastTournamentStatus)
        const currentMatch = this.currentMatches.get(tournamentId);
        let currentMatchInfo: TournamentMatchInfo | null = null;
        if (currentMatch) {
            const tournamentMatchData = await this.tournamentRepository.findTournamentMatchByMatchId(currentMatch.match_id);
            if (tournamentMatchData) {
                currentMatchInfo = await this.buildMatchInfo(tournamentMatchData, currentMatch);
            }
        }

        const totalRounds = Math.ceil(Math.log2(tournament.participant_ids.length));
        const currentRound = tournament.status === "finished" ? totalRounds : (currentMatchInfo?.round_number || 1);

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

        console.log(`[TournamentGameManager] Broadcasting tournament results to all participants:`, tournament.participant_ids);
        console.log(`[TournamentGameManager] Tournament results data:`, tournamentStatus);

        // Send to all tournament participants
        let successCount = 0;
        for (const participantId of tournament.participant_ids) {
            const sent = this.wsService.sendMessageToUser(participantId, resultsMessage);
            if (sent) {
                successCount++;
                console.log(`[TournamentGameManager] Sent tournament.results to user ${participantId}: success`);
            } else {
                console.warn(`[TournamentGameManager] Failed to send tournament.results to user ${participantId}`);
            }
        }

        console.log(`[TournamentGameManager] Tournament results broadcast completed: ${successCount}/${tournament.participant_ids.length} participants reached`);
    }

    // broadcastTournamentRoomStatus は不要 - tournament.ready が存在しないため削除
}