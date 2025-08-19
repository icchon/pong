export class RoomNotFoundError extends Error {
	constructor(message = "Room not found") {
		super(message);
		this.name = "RoomNotFoundError";
	}
}

export class RoomInvalidStateError extends Error {
	constructor(message = "Room is in an invalid state") {
		super(message);
		this.name = "RoomInvalidStateError";
	}
}

export class RoomNotReadyError extends Error {
	constructor(message = "Room is not ready for the operation") {
		super(message);
		this.name = "RoomNotReadyError";
	}
}
