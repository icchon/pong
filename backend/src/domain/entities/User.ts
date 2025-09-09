import { plainToInstance } from "class-transformer";
import { UserData } from "@pong/shared/types/userData";

/**
 * Userの定義
 * @param user_id - ユーザーのID。nullの場合は新規作成時
 * @param name - ユーザーの名前
 * @param created_at - ユーザーの作成日時
 * @param updated_at - ユーザーの更新日時
 * @param identifier - ユーザーの識別子（例: email, usernameなど）
 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
 * @throws エラーが発生した場合はErrorをスローします。
 */

export class User implements UserData {
	constructor(
		public readonly user_id: number,
		public readonly name: string,
		public readonly created_at: string,
		public updated_at: string,
		public readonly identifier: string,
		public is_ready: boolean = false
	) {}

	static toInstance<T>(user: T): User | null {
		if (!user) return null;
		const userInstance: User = plainToInstance(User, user);
		// is_readyフィールドのためのSQLite整数（1/0）をbooleanに変換
		if (typeof (userInstance as any).is_ready === "number") {
			userInstance.is_ready = Boolean((userInstance as any).is_ready);
		}
		return userInstance;
	}

	static toInstances<T>(users: T[]): User[] {
		if (!users) return [];
		const userInstances = users
			.map((u) => this.toInstance(u))
			.filter((user): user is User => user !== null);
		return userInstances;
	}
}
