import { plainToInstance } from "class-transformer";

export class TournamentMatch {
	constructor(
		public readonly match_id: number,
		public readonly tournament_id: number,
		public readonly round_number: number,
		public readonly match_order_in_round: number,
		public readonly is_bye: boolean
	) {}

	public static toInstance<T>(tournamentMatch: T): TournamentMatch | null {
		if (!tournamentMatch) return null;
		const tournamentMatchInstance: TournamentMatch = plainToInstance(
			TournamentMatch,
			tournamentMatch
		);
		// SQLiteの0/1をbooleanに変換
		if (typeof (tournamentMatch as any).is_bye === 'number') {
			(tournamentMatchInstance as any).is_bye = Boolean((tournamentMatch as any).is_bye);
		}
		return tournamentMatchInstance;
	}
}
