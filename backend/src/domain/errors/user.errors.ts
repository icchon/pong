// ユーザーが見つからない
export class UserNotFoundError extends Error {
	constructor(id: number | string) {
		super(`User with identifier '${id}' was not found.`);
		this.name = "UserNotFoundError";
	}
}

// ユーザーIDが必要な場面で提供されなかった
export class UserIdRequiredError extends Error {
	constructor() {
		super("User ID is required in the request.");
		this.name = "UserIdRequiredError";
	}
}

// ユーザーがすでにルームに参加している
export class UserAlreadyInRoomError extends Error {
	constructor() {
		super("User is already in a room.");
		this.name = "UserAlreadyInRoomError";
	}
}

// 指定されたゲームタイプが存在しない
export class GameTypeNotFoundError extends Error {
	constructor() {
		super("Game type is not found.\nAvailable game types are: 'duel', 'tournament'");
		this.name = "GameTypeNotFoundError";
	}
}

// ページネーションのパラメータが不正
export class InvalidPaginationError extends Error {
	constructor() {
		super("Invalid pagination parameters.");
		this.name = "InvalidPaginationError";
	}
}
