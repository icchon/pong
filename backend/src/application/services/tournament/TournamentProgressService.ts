import { Tournament } from "../../../domain/entities/Tournament";
import { Match } from "../../../domain/entities/Match";
import { User } from "../../../domain/entities/User";
import { StartTournament } from "../../usecases/game/StartTournament";
import { HandleTournamentMatchResult } from "../../usecases/game/HandleTournamentMatchResult";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { TournamentHandler } from "../../ws/handlers/TournamentHandler";
import { Result, ok, err } from "neverthrow";

export class TournamentProgressService {
	constructor(
		private readonly startTournament: StartTournament,
		private readonly handleTournamentMatchResult: HandleTournamentMatchResult,
		private readonly tournamentRepository: ITournamentRepository,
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
	 */
	public async broadcastCurrentTournamentStatus(
		tournamentId: number,
		roomId: number
	): Promise<void> {
		await TournamentHandler.broadcastTournamentProgress(
			tournamentId,
			roomId,
			this.tournamentRepository,
			this.userRepository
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
			const currentMatch = matches?.find((match: any) => !match.isFinished());

			if (currentMatch) {
				console.log(`Starting match ${currentMatch.match_id} for tournament ${tournamentId}`);

				// 現在のマッチ情報をブロードキャスト
				const participants = await Promise.all([
					this.userRepository.findById(currentMatch.participant_ids[0]),
					this.userRepository.findById(currentMatch.participant_ids[1])
				]);

				if (participants[0] && participants[1]) {
					await TournamentHandler.broadcastTournamentProgress(
						tournamentId,
						roomId,
						this.tournamentRepository,
						this.userRepository,
						currentMatch
					);
				}

				// ランダム勝者決定で試合を自動終了（3-5秒後）
				const delay = Math.random() * 2000 + 3000; // 3-5秒のランダム遅延
				setTimeout(async () => {
					await this.finishMatchWithRandomWinner(tournamentId, currentMatch);
				}, delay);
			}
		} catch (error) {
			console.error("Error starting next match:", error);
		}
	}

	/**
	 * ランダム勝者でマッチを終了し、次のマッチを進行
	 */
	private async finishMatchWithRandomWinner(
		tournamentId: number,
		match: Match
	): Promise<void> {
		try {
			console.log(`Finishing match ${match.match_id} with random winner`);

			// ランダムに勝者を決定
			const randomWinnerIndex = Math.floor(Math.random() * match.participant_ids.length);
			const winnerId = match.participant_ids[randomWinnerIndex];

			// スコアを設定（勝者10点、敗者0-9点）
			const winnerScore = 10;
			const loserScore = Math.floor(Math.random() * 10);

			if (randomWinnerIndex === 0) {
				match.endMatch(winnerId, winnerScore, loserScore);
			} else {
				match.endMatch(winnerId, loserScore, winnerScore);
			}

			console.log(`Match ${match.match_id} finished. Winner: ${winnerId}`);

			// マッチ結果を処理
			const result = await this.handleTournamentMatchResult.execute(tournamentId, match);
			if (result.isErr()) {
				console.error("Error handling match result:", result.error);
				return;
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
		} catch (error) {
			console.error("Error finishing match with random winner:", error);
		}
	}

	/**
	 * トーナメント進行を手動でトリガー（デバッグ用）
	 */
	public async triggerTournamentProgress(tournamentId: number, roomId: number): Promise<void> {
		await this.startNextMatchIfReady(tournamentId, roomId);
	}
}