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
		const winnerId: number = match.winner_id as number;
		const loserId: number = match.participant_ids.find((id) => id !== winnerId) as number;
		const gameType: string = room.game_type;

		const {winnerStats, loserStats} = await this.findUserGameStats(
			{ winnerId, loserId },
			gameType
		);

		const { newWinnerRating, newLoserRating } = this.calculateEloRating(
			{ winnerStats, loserStats },
			gameType
		);

        // entitieを更新
        winnerStats.updateWins(newWinnerRating);
        loserStats.updateLosses(newLoserRating);

        // user_game_statsを更新
        await this.userGameStatsRepository.update(winnerStats);
		await this.userGameStatsRepository.update(loserStats);

        // rating_historyを記録
		await this.ratingHistoryRepository.create(winnerStats, match.match_id);
		await this.ratingHistoryRepository.create(loserStats, match.match_id);
	}

	private async findUserGameStats(
		{ winnerId, loserId }: { winnerId: number; loserId: number },
		gameType: string
	): Promise<{winnerStats: UserGameStats, loserStats: UserGameStats}> {
		const [winnerStats, loserStats] = await Promise.all([
			this.userGameStatsRepository.findOrCreate(winnerId, gameType),
			this.userGameStatsRepository.findOrCreate(loserId, gameType),
		]);

		return {winnerStats, loserStats};
	}

	private calculateEloRating(
		{ winnerStats, loserStats }: { winnerStats: UserGameStats; loserStats: UserGameStats },
		gameType: string
	): { newWinnerRating: number; newLoserRating: number } {
		// TODO: Eloレーティングなどの計算ロジックを実装

        const K = 64;

        const expectedScoreWinner = 1 / (1 + Math.pow(10, (loserStats.currentRating - winnerStats.currentRating) / 400));
        const expectedScoreLoser = 1 / (1 + Math.pow(10, (winnerStats.currentRating - loserStats.currentRating) / 400));

        const newWinnerRating = winnerStats.currentRating + K * (1 - expectedScoreWinner);
        const newLoserRating = loserStats.currentRating + K * (0 - expectedScoreLoser);

        return { newWinnerRating, newLoserRating };
	}
}
