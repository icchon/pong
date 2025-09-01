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

		const usersStats: UserGameStats[] = await this.findUserGameStats(
			{ winnerId, loserId },
			gameType
		);

		const newStats: UserGameStats[] = this.calculateRating(
			{ winner: usersStats[0], loser: usersStats[1] },
			gameType
		);

		await this.updateUserGameStats(newStats);

		await this.recordRatingHistory(newStats, match.match_id);
	}

	private async findUserGameStats(
		{ winnerId, loserId }: { winnerId: number; loserId: number },
		gameType: string
	): Promise<[UserGameStats, UserGameStats]> {
		const [winnerStats, loserStats] = await Promise.all([
			this.userGameStatsRepository.findOrCreate(winnerId, gameType),
			this.userGameStatsRepository.findOrCreate(loserId, gameType),
		]);

		return [winnerStats, loserStats];
	}

	// 現状duel, tournamentもプレイしたMatchの身でレート、勝利数を変更している
	// tournamentで1位になった回数等を保存したい場合は別の処理を追加する必要がある
	// gameTypeは使用していないがもし将来的にゲーム毎にレート計算を変える場合に備えて引数として受け取る
	private calculateRating(
		{ winner, loser }: { winner: UserGameStats; loser: UserGameStats },
		gameType: string
	): UserGameStats[] {
		// TODO: Eloレーティングなどの計算ロジックを実装

		const newWinnerRatio = winner.currentRating + 10;
		const newLoserRatio = loser.currentRating - 10;

		winner.updateWins(newWinnerRatio);
		loser.updateLosses(newLoserRatio);
		return [winner, loser];
	}

	private async updateUserGameStats(newUserGameStats: UserGameStats[]): Promise<void> {
		await this.userGameStatsRepository.update(newUserGameStats[0]);
		await this.userGameStatsRepository.update(newUserGameStats[1]);
	}

	private async recordRatingHistory(
		userGameStats: UserGameStats[],
		matchId: number
	): Promise<void> {
		await this.ratingHistoryRepository.create(userGameStats[0], matchId);
		await this.ratingHistoryRepository.create(userGameStats[1], matchId);
	}
}
