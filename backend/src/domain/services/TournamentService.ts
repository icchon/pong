import { Result, err, ok } from "neverthrow";
import { TournamentMatch } from "../entities/TournamentMatch";
import { Tournament } from "../entities/Tournament";
import { Match } from "../entities/Match";
import { User } from "../entities/User";
import { ITournamentRepository } from "../repositories/ITournamentRepository";
import { IMatchRepository } from "../repositories/IMatchRepository";
import { IUserRepository } from "../repositories/IUserRepository";
import { MatchNotFoundError, TournamentNotFoundError, UserNotFoundError } from "../errors";

export type NextMatchResult =
	| { type: "WAITING_OPPONENT" }
	| { type: "MATCH_START"; opponentId: number; roundNumber: number; matchOrderInRound: number }
	| { type: "TOURNAMENT_FINISHED"; winnerId: number };

export class TournamentService {
	constructor(
		private readonly tournamentRepository: ITournamentRepository,
		private readonly matchRepository: IMatchRepository,
		private readonly userRepository: IUserRepository
	) {}

	/**
	 * トーナメントを開始し、最初のラウンドのマッチを作成・永続化するドメインロジック
	 * @param tournament 開始するトーナメントのエンティティ
	 * @returns 作成された最初のラウンドのマッチの配列
	 */
	public async createInitialMatches(tournament: Tournament): Promise<Match[]> {
		console.log(
			`[TournamentService] Creating initial matches for tournament ${tournament.tournament_id}`
		);
		console.log(
			`[TournamentService] Tournament status: ${tournament.status}, participants: ${tournament.participant_ids.length}, max: ${tournament.max_participants}`
		);

		// tournament.status が 'in_progress' に変わる
		const bracket = tournament.start();
		console.log(`[TournamentService] Bracket created:`, bracket);

		if (bracket.length === 0) {
			console.log(
				`[TournamentService] No bracket created - tournament.start() returned empty array`
			);
			return [];
		}

		const createdMatches: Match[] = [];

		// ブラケット情報に基づいて、リポジトリを使い1ラウンド目のマッチを作成・永続化する
		for (const [index, matchTuple] of bracket.entries()) {
			const newMatch = await this.matchRepository.create(tournament.room_id, matchTuple);

			await this.tournamentRepository.addTournamentMatch({
				match_id: newMatch.match_id,
				tournament_id: tournament.tournament_id,
				round_number: 1,
				match_order_in_round: index + 1,
				is_bye: matchTuple[1] === null,
			});
			createdMatches.push(newMatch);
		}

		return createdMatches;
	}

	/**
	 * トーナメントの次のマッチを見つける
	 * @param tournamentId - トーナメントのID
	 * @param finishedMatch - 終了したマッチ
	 * @returns 次のマッチの情報
	 */
	public async findNextMatch(
		tournamentId: number,
		finishedMatch: Match
	): Promise<Result<NextMatchResult, Error>> {
		// 次のマッチを見つけるロジックを実装
		const currentMatchInfo: TournamentMatch | null =
			await this.tournamentRepository.findTournamentMatchByMatchId(finishedMatch.match_id);

		if (!currentMatchInfo) {
			return err(new MatchNotFoundError(finishedMatch.match_id));
		}

		const pairMatchOrder = this.nextMatchOrder(currentMatchInfo.match_order_in_round);

		const siblingMatchInfo: TournamentMatch | null =
			await this.tournamentRepository.findTournamentMatchByOrder(
				tournamentId,
				currentMatchInfo.round_number,
				pairMatchOrder
			);

		if (!siblingMatchInfo) {
			return this.handleByeOrFinalMatch(tournamentId, finishedMatch, currentMatchInfo);
		} else {
			return this.handlePairedMatch(siblingMatchInfo);
		}
	}

	private async handleByeOrFinalMatch(
		tournamentId: number,
		finishedMatch: Match,
		currentMatchInfo: TournamentMatch
	): Promise<Result<NextMatchResult, Error>> {
		const isFinal = await this.isFinalMatch(
			finishedMatch.room_id,
			tournamentId,
			currentMatchInfo.round_number
		);

		if (isFinal) {
			if (finishedMatch.winner_id === null) {
				return err(new UserNotFoundError("Finished match has no winner."));
			}
			return ok({ type: "TOURNAMENT_FINISHED", winnerId: finishedMatch.winner_id });
		}

		//TODO 不戦勝のロジック
		return ok({ type: "WAITING_OPPONENT" });
	}

	private async handlePairedMatch(
		siblingMatchInfo: TournamentMatch
	): Promise<Result<NextMatchResult, Error>> {
		const siblingMatch: Match | null = await this.matchRepository.findById(
			siblingMatchInfo.match_id
		);
		if (!siblingMatch || siblingMatch.isFinished() === false) {
			return ok({ type: "WAITING_OPPONENT" });
		}

		// index調整 + 1
		const nextRoundNumber = siblingMatchInfo.round_number + 1;
		const nextMatchorderInRound = Math.ceil(siblingMatchInfo.match_order_in_round / 2);

		return ok({
			type: "MATCH_START",
			opponentId: siblingMatch.winner_id as number,
			roundNumber: nextRoundNumber,
			matchOrderInRound: nextMatchorderInRound,
		});
	}

	/**
	 * 次のマッチをセットアップする
	 * @param tournamentId - トーナメントのID
	 * @param roomId - ルームのID
	 * @param participants - 参加者のID
	 * @param roundNumber - ラウンド番号
	 * @param matchOrderInRound - ラウンド内のマッチ順
	 */
	public async setupNextMatch(
		tournamentId: number,
		match: Match,
		nextStep: Extract<NextMatchResult, { type: "MATCH_START" }>
	): Promise<Result<Match, Error>> {
		const nextMatch: Match = await this.matchRepository.create(match.room_id, [
			match.winner_id as number,
			nextStep.opponentId,
		]);

		await this.tournamentRepository.addTournamentMatch({
			match_id: nextMatch.match_id,
			tournament_id: tournamentId,
			round_number: nextStep.roundNumber,
			match_order_in_round: nextStep.matchOrderInRound,
			is_bye: false,
		});

		return ok(nextMatch);
	}

	/**
	 * トーナメントを終了する
	 * @param roomId - ルームのID
	 * @param tournamentId - トーナメントのID
	 * @param winnerId - 勝者のユーザーID
	 * @return Tournament
	 */
	public async finishTournament(
		roomId: number,
		tournamentId: number,
		winnerId: number
	): Promise<Result<Tournament, Error>> {
		console.log(
			`[TournamentService] finishTournament called - roomId: ${roomId}, tournamentId: ${tournamentId}, winnerId: ${winnerId}`
		);

		const tournament: Tournament | null = await this.tournamentRepository.findById(
			roomId,
			tournamentId
		);
		if (!tournament) {
			console.error(
				`[TournamentService] Tournament not found - roomId: ${roomId}, tournamentId: ${tournamentId}`
			);
			return err(new TournamentNotFoundError(tournamentId));
		}
		console.log(
			`[TournamentService] Tournament found - status: ${tournament.status}, current winner_id: ${tournament.winner_id}`
		);

		const winner: User | null = await this.userRepository.findById(winnerId);
		if (!winner) {
			console.error(`[TournamentService] Winner user not found - winnerId: ${winnerId}`);
			return err(new UserNotFoundError("Winner user not found"));
		}
		console.log(
			`[TournamentService] Winner user found - name: ${winner.name}, user_id: ${winner.user_id}`
		);

		console.log(`[TournamentService] Calling tournament.finish(winner)...`);
		const finishResult = tournament.finish(winner);
		console.log(`[TournamentService] Tournament.finish() returned: ${finishResult}`);
		console.log(
			`[TournamentService] Tournament AFTER finish() call - status: ${tournament.status}, winner_id: ${tournament.winner_id}`
		);

		console.log(`[TournamentService] Updating tournament in database...`);
		await this.tournamentRepository.update(tournament);
		console.log(`[TournamentService] Tournament updated in database`);

		console.log(
			`[TournamentService] Returning tournament - status: ${tournament.status}, winner_id: ${tournament.winner_id}`
		);
		return ok(tournament);
	}

	/**
	 * Utils
	 */

	private async isFinalMatch(
		roomId: number,
		tournamentId: number,
		currentRound: number
	): Promise<boolean> {
		// トーナメントの最終ラウンドかどうかを判定するロジックを実装
		const tournament = await this.tournamentRepository.findById(roomId, tournamentId);
		if (!tournament) {
			return false;
		}
		const totalRound = Math.ceil(Math.log2(tournament.participant_ids.length));
		return currentRound === totalRound;
	}

	private nextMatchOrder(currentOrder: number): number {
		return currentOrder % 2 === 1 ? currentOrder + 1 : currentOrder - 1;
	}

	/**
	 * トーナメントの未開始マッチ（status='waiting'）を取得する
	 * @param tournamentId トーナメントID
	 * @returns 未開始マッチの配列
	 */
	public async findPendingMatches(tournamentId: number): Promise<Result<Match[], Error>> {
		try {
			console.log(
				`[TournamentService] Finding pending matches for tournament ${tournamentId}`
			);

			// トーナメントのマッチを取得
			const tournamentMatches =
				await this.tournamentRepository.findTournamentMatchesByTournamentId(tournamentId);

			const pendingMatches: Match[] = [];
			for (const tm of tournamentMatches) {
				// 各マッチの詳細を取得
				const match = await this.matchRepository.findById(tm.match_id);
				if (match && match.status === "waiting") {
					pendingMatches.push(match);
				}
			}

			console.log(`[TournamentService] Found ${pendingMatches.length} pending matches`);
			return ok(pendingMatches);
		} catch (error) {
			console.error(`[TournamentService] Error finding pending matches:`, error);
			return err(error as Error);
		}
	}
}
