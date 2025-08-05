import { Match } from "../entities/Match";

export interface IMatchRepository {
    /**
     * Matchエンティティを受け取り、データベースに新しいマッチを作成します。
     * 作成されたマッチは、match_idが設定された状態で返されます。
     * @param match - 作成するマッチ情報
     * @returns 作成されたマッチ
     * @throws エラーが発生した場合はErrorをスローします。
     */
    create(match: Match): Promise<Match>;
    /**
     * Matchエンティティを受け取り、データベースのマッチ情報を更新します。
     * statusが"finished"の場合、finished_atプロパティも更新されます。
     * @param match - 更新するマッチ情報
     * @returns 更新が成功した場合はtrue、失敗した場合はfalse
     * @throws エラーが発生した場合はErrorをスローします。
     */
    update(match: Match): Promise<boolean>;
    /**
     * マッチ情報をIDで検索する
     * @param matchId - 検索するマッチのID
     * @returns マッチが見つかった場合はMatchエンティティ、見つからなかった場合はnull
     * @throws エラーが発生した場合はErrorをスローします。
     */
    findById(matchId: number): Promise<Match | null>;
    /**
     * ユーザーIDでマッチ履歴を検索する
     * @param userId - 検索するユーザーのID
     * @returns ユーザーが参加したマッチのリスト
     * @throws エラーが発生した場合はErrorをスローします。
     */
    findHistoryByUserId(userId: number): Promise<Match[]>;
}