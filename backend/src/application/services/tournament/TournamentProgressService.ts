import { Tournament } from "../../../domain/entities/Tournament";
import { Match } from "../../../domain/entities/Match";
import { User } from "../../../domain/entities/User";
import { StartTournament } from "../../usecases/game/StartTournament";
import { HandleTournamentMatchResult } from "../../usecases/game/HandleTournamentMatchResult";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { TournamentHandler } from "../../ws/handlers/TournamentHandler";
import { Result, ok, err } from "neverthrow";

export class TournamentProgressService {
	constructor(
		private readonly startTournament: StartTournament,
		private readonly handleTournamentMatchResult: HandleTournamentMatchResult,
		private readonly tournamentRepository: ITournamentRepository,
		private readonly matchRepository: IMatchRepository,
		private readonly userRepository: IUserRepository,
		private readonly roomRepository: IRoomRepository
	) {}

	/**
	 * トーナメントを開始し、WebSocketでブロードキャストする
	 */
	public async startTournamentWithBroadcast(roomId: number): Promise<Result<Tournament, Error>> {
		console.log(`Starting tournament for room ${roomId}`);

		// ルーム情報を取得
		const room = await this.roomRepository.findByRoomId(roomId);
		if (!room) {
			return err(new Error(`Room not found: ${roomId}`));
		}

		// トーナメント開始
		const tournamentResult = await this.startTournament.execute(room);
		if (tournamentResult.isErr()) {
			return tournamentResult;
		}

		const tournament = tournamentResult.value;

		// 参加者情報を取得
		const participants = await Promise.all(
			tournament.participant_ids.map(async (userId: number) => {
				const user = await this.userRepository.findById(userId);
				return user;
			})
		);
		const validParticipants = participants.filter((user: User | null): user is User => user !== null);

		// トーナメント開始をブロードキャスト
		TournamentHandler.broadcastTournamentStart(tournament, validParticipants);

		// 最初のマッチの状況をブロードキャスト
		await this.broadcastCurrentTournamentStatus(tournament.tournament_id, roomId);

		// 最初のマッチを自動開始（少し遅延を入れて）
		setTimeout(async () => {
			await this.startNextMatchIfReady(tournament.tournament_id, roomId);
		}, 2000);

		return tournamentResult;
	}

	/**
	 * トーナメントの現在状況をブロードキャスト
	 * TournamentHandler.broadcastTournamentProgressへのプロキシ
	 */
	public async broadcastCurrentTournamentStatus(
		tournamentId: number,
		roomId: number,
		currentMatch?: Match
	): Promise<void> {
		await TournamentHandler.broadcastTournamentProgress(
			tournamentId,
			roomId,
			this.tournamentRepository,
			this.userRepository,
			currentMatch
		);
	}

	/**
	 * 次のマッチが準備できていれば自動開始
	 */
	private async startNextMatchIfReady(tournamentId: number, roomId: number): Promise<void> {
		try {
			console.log(`Checking if next match is ready for tournament ${tournamentId}`);

			// 現在進行中のマッチを確認
			const tournament = await this.tournamentRepository.findById(roomId, tournamentId);
			if (!tournament) {
				console.error(`Tournament not found: ${tournamentId}`);
				return;
			}

			if (tournament.status !== "in_progress") {
				console.log(`Tournament ${tournamentId} is not in progress`);
				return;
			}

			// 現在のマッチを取得（簡略化のため、最新のマッチを取得）
			// TODO: より正確な現在マッチ取得ロジックを実装
			const matches = await this.tournamentRepository.getAllMatchesForTournament(tournamentId);
			const currentMatch = matches?.find(match => !match.isFinished());

			if (currentMatch) {
				console.log(`Starting match ${currentMatch.match_id} for tournament ${tournamentId}`);

				// 実際のMatchエンティティを取得してブロードキャスト
				const matchEntity = await this.matchRepository.findById(currentMatch.match_id);
				if (matchEntity) {
					await this.broadcastCurrentTournamentStatus(tournamentId, roomId, matchEntity);
					
					// 実際のゲームを開始（GameManagerを通じて）
					// TODO: GameManagerとの連携を実装する必要がある場合はここで呼び出す
					console.log(`[TournamentProgressService] Match ${matchEntity.match_id} is ready to start. Waiting for actual game result.`);
				} else {
					await this.broadcastCurrentTournamentStatus(tournamentId, roomId);
					console.log(`[TournamentProgressService] Match entity not found for match ${currentMatch.match_id}`);
				}
			}
		} catch (error) {
			console.error("Error starting next match:", error);
		}
	}


	/**
	 * ゲーム結果を受け取ってトーナメントを進行させる
	 * GameManagerから呼び出される
	 */
	public async handleGameResult(
		tournamentId: number,
		match: Match
	): Promise<Result<any, Error>> {
		try {
			console.log(`[TournamentProgressService] Handling game result for tournament ${tournamentId}, match ${match.match_id}, winner: ${match.winner_id}`);

			// マッチ結果を処理
			const result = await this.handleTournamentMatchResult.execute(tournamentId, match);
			if (result.isErr()) {
				console.error("Error handling match result:", result.error);
				return result;
			}

			const output = result.value;

			// 状況をブロードキャスト
			await this.broadcastCurrentTournamentStatus(tournamentId, match.room_id);

			// 次のアクションを実行
			switch (output.type) {
				case "MATCH_START":
					console.log(`Next match will start: ${output.nextMatch.match_id}`);
					// 次のマッチを少し遅延後に開始
					setTimeout(async () => {
						await this.startNextMatchIfReady(tournamentId, match.room_id);
					}, 2000);
					break;

				case "TOURNAMENT_FINISHED":
					console.log(`Tournament ${tournamentId} finished. Winner: ${output.winnerId}`);
					// トーナメント終了をブロードキャスト
					await this.broadcastCurrentTournamentStatus(tournamentId, match.room_id);
					break;

				case "WAITING_OPPONENT":
					console.log(`Waiting for opponent in tournament ${tournamentId}`);
					// 少し待ってから次のマッチをチェック
					setTimeout(async () => {
						await this.startNextMatchIfReady(tournamentId, match.room_id);
					}, 1000);
					break;
			}

			return ok(output);
		} catch (error) {
			console.error("Error handling game result:", error);
			return err(new Error("Failed to handle game result"));
		}
	}

	/**
	 * トーナメント進行を手動でトリガー（デバッグ用）
	 */
	public async triggerTournamentProgress(tournamentId: number, roomId: number): Promise<void> {
		await this.startNextMatchIfReady(tournamentId, roomId);
	}
}