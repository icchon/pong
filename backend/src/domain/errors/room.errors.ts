// ルームが見つからない
export class RoomNotFoundError extends Error {
	constructor(message = "Room not found") {
		super(message);
		this.name = "RoomNotFoundError";
	}
}

// ルームの状態が無効
export class RoomInvalidStateError extends Error {
	constructor(message = "Room is in an invalid state") {
		super(message);
		this.name = "RoomInvalidStateError";
	}
}

// ルームが準備できていない
export class RoomNotReadyError extends Error {
	constructor(message = "Room is not ready for the operation") {
		super(message);
		this.name = "RoomNotReadyError";
	}
}

// ルームの参加人数が上限に達している
export class RoomFullError extends Error {
	constructor(message = "Room is full") {
		super(message);
		this.name = "RoomFullError";
	}
}
