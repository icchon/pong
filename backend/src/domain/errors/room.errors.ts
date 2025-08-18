// ベースとなるエラークラスを定義すると便利です
export class RoomError extends Error {
	constructor(message: string) {
		super(message);
		// エラー名を設定します
		this.name = this.constructor.name;
	}
}

// 具体的なエラーを定義します
export class RoomIsFullError extends RoomError {
	constructor() {
		super("This room is full.");
	}
}

export class InvalidPasswordError extends RoomError {
	constructor() {
		super("The password is incorrect.");
	}
}

export class UserAlreadyInRoomError extends RoomError {
	constructor() {
		super(`The user is already in another room.`);
	}
}
