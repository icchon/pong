// ベースとなるユーザー関連のエラークラス
export class UserError extends Error {
	constructor(message: string) {
		super(message);
		this.name = this.constructor.name;
	}
}


// ユーザーが見つからない
export class UserNotFoundError extends UserError {
	constructor(id: number | string) {
		super(`User with identifier '${id}' was not found.`);
	}
}

// ユーザーIDが必要な場面で提供されなかった
export class UserIdRequiredError extends UserError {
	constructor() {
		super("User ID is required in the request.");
	}
}
