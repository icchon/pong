// トーナメントが見つからない
export class TournamentNotFoundError extends Error {
	constructor(id: number | string) {
		super(`Tournament with identifier '${id}' was not found.`);
		this.name = "TournamentNotFoundError";
	}
}

// トーナメントの人数が不正
export class InvalidTournamentParticipantsError extends Error {
	constructor(participantCount: number) {
		super(`Invalid number of participants: ${participantCount}.`);
		this.name = "InvalidTournamentParticipantsError";
	}
}
