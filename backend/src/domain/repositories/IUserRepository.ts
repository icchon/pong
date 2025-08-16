import { User } from "../entities/User";

export interface IUserRepository {
	/**
	 * ユーザーを新規作成する
	 * @param user - 作成するユーザー情報
	 * @returns 作成されたユーザー
	 */
	create(name: string, identifier: string): Promise<User>;
	/**
	 * ユーザー情報を更新する
	 * @param user - 更新するユーザー情報
	 * @returns 更新されたユーザー
	 */
	update(user: User): Promise<boolean>;
	/**
	 * ユーザー情報をIDで検索する
	 * @param userId - 検索するユーザーのID
	 * @returns ユーザー情報
	 */
	findById(userId: number): Promise<User | null>;
	// /**
	//  * ユーザー情報を識別子で検索する
	//  * @param identifier - 検索するユーザーの識別子
	//  * @returns ユーザー情報
	//  */
	findByIdentifier(identifier: string): Promise<User | null>;
    /**
     * ユーザー情報を削除する
     * @param userId - 削除するユーザーのID
     * @returns 削除が成功した場合はtrue、失敗した場合はfalse
     * @throws エラーが発生した場合はErrorをスローします。
     */
    delete(userId: number): Promise<boolean>;
}
