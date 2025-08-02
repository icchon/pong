import { User } from "../entities/User";

export interface IUserRepository {
    /**
     * ユーザーを新規作成する
     * @param user - 作成するユーザー情報
     * @returns 作成されたユーザー
     */
    create(user: User): User;
    /**
       * ユーザー情報を更新する
       * @param user - 更新するユーザー情報
       * @returns 更新されたユーザー
       */
    update(user: User): User;
    /**
     * ユーザー情報をIDで検索する
     * @param userId - 検索するユーザーのID
     * @returns ユーザー情報
     */
    findById(userId: number): User | null;
    /**
     * ユーザー情報を識別子で検索する
     * @param identifier - 検索するユーザーの識別子
     * @returns ユーザー情報
     */
    findByIdentifier(identifier: string): User | null;
    // JWT保存用
    saveAppToken(userId: number, appToken: string): void;
}