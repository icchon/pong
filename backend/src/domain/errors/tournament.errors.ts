// トーナメントが見つからない
export class TournamentNotFoundError extends Error {
	constructor(id: number | string) {
		super(`Tournament with identifier '${id}' was not found.`);
		this.name = "TournamentNotFoundError";
	}
}
