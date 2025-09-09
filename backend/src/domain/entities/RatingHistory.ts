import { plainToInstance } from "class-transformer";

export class RatingHistory {
	constructor(
		public readonly id: number,
		public readonly user_id: number,
		public readonly game_type: string,
		public readonly rating: number,
		public readonly match_id: number
	) {}

	static toInstance<T>(ratio: T): RatingHistory | null {
		if (!ratio) return null;
		const RatingHistoryInstance: RatingHistory = plainToInstance(RatingHistory, ratio);
		return RatingHistoryInstance;
	}
}
