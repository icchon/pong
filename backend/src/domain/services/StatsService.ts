import { Match } from "../entities/Match";
import { Room } from "../entities/Room";
import { IUserGameStatsRepository } from "../repositories/IUserGameStatsRepository";
import { IRatingHistoryRepository } from "../repositories/IRatingHistoryRepository";
import { User } from "../entities/User";
import { UserGameStats } from "../entities/UserGameStats";

export class StatsService {
	constructor(
		private readonly userGameStatsRepository: IUserGameStatsRepository,
		private readonly ratingHistoryRepository: IRatingHistoryRepository
	) {}

	public async updateUsersStats(match: Match, room: Room): Promise<void> {
		console.log(
			`[StatsService] updateUsersStats called for match ${match.match_id}, game_type: ${room.game_type}`
		);

		const winnerId: number = match.winner_id as number;
		const loserId: number = match.participant_ids.find((id) => id !== winnerId) as number;

		console.log(`[StatsService] Winner ID: ${winnerId}, Loser ID: ${loserId}`);
		console.log(`[StatsService] Match participant_ids: ${match.participant_ids}`);

		const { winnerStats, loserStats } = await this.findUserGameStats(
			{ winnerId, loserId },
			room.game_type
		);

		console.log(
			`[StatsService] Current stats - Winner: ${winnerStats.currentRating}, Loser: ${loserStats.currentRating}`
		);

		const { newWinnerRating, newLoserRating } = this.calculateEloRating({
			winnerStats,
			loserStats,
		});

		console.log(
			`[StatsService] New ratings - Winner: ${newWinnerRating}, Loser: ${newLoserRating}`
		);

		// entitieを更新
		winnerStats.updateWins(newWinnerRating);
		loserStats.updateLosses(newLoserRating);

		console.log(
			`[StatsService] Updated entities - Winner wins: ${winnerStats.totalWins}, Loser losses: ${loserStats.totalLosses}`
		);

		// user_game_statsを更新
		await this.userGameStatsRepository.update(winnerStats);
		await this.userGameStatsRepository.update(loserStats);

		console.log(`[StatsService] Repository updates completed`);

		// rating_historyを記録
		await this.ratingHistoryRepository.create(winnerStats, match.match_id);
		await this.ratingHistoryRepository.create(loserStats, match.match_id);

		console.log(`[StatsService] ✅ Rating history recorded for match ${match.match_id}`);
	}

	private async findUserGameStats(
		{ winnerId, loserId }: { winnerId: number; loserId: number },
		gameType: string
	): Promise<{ winnerStats: UserGameStats; loserStats: UserGameStats }> {
		const [winnerStats, loserStats] = await Promise.all([
			this.userGameStatsRepository.findOrCreate(winnerId, gameType),
			this.userGameStatsRepository.findOrCreate(loserId, gameType),
		]);

		return { winnerStats, loserStats };
	}

	private calculateEloRating({
		winnerStats,
		loserStats,
	}: {
		winnerStats: UserGameStats;
		loserStats: UserGameStats;
	}): { newWinnerRating: number; newLoserRating: number } {
		const K = 64;

		const expectedScoreWinner =
			1 / (1 + Math.pow(10, (loserStats.currentRating - winnerStats.currentRating) / 400));
		const expectedScoreLoser =
			1 / (1 + Math.pow(10, (winnerStats.currentRating - loserStats.currentRating) / 400));

		const newWinnerRating = Math.round(
			winnerStats.currentRating + K * (1 - expectedScoreWinner)
		);
		const newLoserRating = Math.round(loserStats.currentRating + K * (0 - expectedScoreLoser));

		return { newWinnerRating, newLoserRating };
	}
}
