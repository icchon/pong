// マッチが見つからない
export class MatchNotFoundError extends Error {
	constructor(id: number | string) {
		super(`Match with identifier '${id}' was not found.`);
		this.name = "MatchNotFoundError";
	}
}
