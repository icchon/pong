// ベースとなるユーザー関連のエラークラス
export class UserError extends Error {
	constructor(message: string) {
		super(message);
		this.name = this.constructor.name;
	}
}

// 具体的なエラー: ユーザーが見つからない
export class UserNotFoundError extends UserError {
	constructor(identifier: string) {
		super(`User with identifier '${identifier}' was not found.`);
	}
}
