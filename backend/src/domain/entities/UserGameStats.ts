import { plainToInstance } from "class-transformer";

export class UserGameStats {
	constructor(
		public readonly userId: number,
		public readonly gameType: string,
		private _currentRating: number,
		private _highestRating: number,
		private _totalWins: number,
		private _totalLosses: number,
		private _lastPlayedAt: Date,
		private _updatedAt: Date
	) {}

	public static toInstance<T>(userGameStats: T): UserGameStats | null {
		if (!userGameStats) return null;
		return plainToInstance(UserGameStats, userGameStats);
	}

	public updateWins(newRating: number): void {
		this.updateRating(newRating);
		this._totalWins++;
		this._lastPlayedAt = new Date();
		this._updatedAt = new Date();
	}

	public updateLosses(newRating: number): void {
		this.updateRating(newRating);
		this._totalLosses++;
		this._lastPlayedAt = new Date();
		this._updatedAt = new Date();
	}

	private updateRating(newRating: number): void {
		this._currentRating = newRating;
		if (this._currentRating < 0) {
			this._currentRating = 0;
		}

		if (this._currentRating > this._highestRating) {
			this._highestRating = this._currentRating;
		}
	}

	public get currentRating(): number {
		return this._currentRating;
	}

	public get highestRating(): number {
		return this._highestRating;
	}

	public get totalWins(): number {
		return this._totalWins;
	}

	public get totalLosses(): number {
		return this._totalLosses;
	}

	public get lastPlayedAt(): Date {
		return this._lastPlayedAt;
	}

	public get updatedAt(): Date {
		return this._updatedAt;
	}
}
