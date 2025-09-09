import { plainToInstance, Type } from "class-transformer";

export class UserGameStats {
	constructor(
		private stats_id: number,
		private user_id: number,
		private game_type: string,
		private current_rating: number,
		private highest_rating: number,
		private total_wins: number,
		private total_losses: number,
		private last_played_at: string,
		private updated_at: string
	) {}

	public static toInstance<T>(userGameStats: T): UserGameStats | null {
		if (!userGameStats) return null;
		return plainToInstance(UserGameStats, userGameStats);
	}

	public updateWins(newRating: number): void {
		this.updateRating(newRating);
		this.total_wins++;
		this.last_played_at = new Date().toISOString();
		this.updated_at = new Date().toISOString();
	}

	public updateLosses(newRating: number): void {
		this.updateRating(newRating);
		this.total_losses++;
		this.last_played_at = new Date().toISOString();
		this.updated_at = new Date().toISOString();
	}

	private updateRating(newRating: number): void {
		this.current_rating = newRating;
		if (this.current_rating < 0) {
			this.current_rating = 0;
		}

		if (this.current_rating > this.highest_rating) {
			this.highest_rating = this.current_rating;
		}
	}

	public get statsId(): number {
		return this.stats_id;
	}

	public get userId(): number {
		return this.user_id;
	}

	public get gameType(): string {
		return this.game_type;
	}

	public get currentRating(): number {
		return this.current_rating;
	}

	public get highestRating(): number {
		return this.highest_rating;
	}

	public get totalWins(): number {
		return this.total_wins;
	}

	public get totalLosses(): number {
		return this.total_losses;
	}

	public get lastPlayedAt(): string {
		return this.last_played_at;
	}

	public get updatedAt(): string {
		return this.updated_at;
	}
}
