// ベースとなるエラークラスを定義すると便利です
export class RoomError extends Error {
	constructor(message: string) {
		super(message);
		// エラー名を設定します
		this.name = this.constructor.name;
	}
}

// 部屋が満員
export class RoomIsFullError extends RoomError {
	constructor() {
		super("This room is full.");
	}
}
// すでに部屋に参加している
export class UserAlreadyInRoomError extends RoomError {
	constructor() {
		super(`The user is already in another room.`);
	}
}
