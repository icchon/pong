import { Match } from "../../../../domain/entities/Match";

export type HandleTournamentMatchResultOutput =
	| { type: "WAITING_OPPONENT" }
	| { type: "MATCH_START"; nextMatch: Match }
	| { type: "TOURNAMENT_FINISHED"; winnerId: number };
