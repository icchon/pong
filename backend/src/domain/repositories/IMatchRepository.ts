import { Match } from "../entities/Match";

export interface IMatchRepository {
	/**
	 * Matchエンティティを受け取り、データベースに新しいマッチを作成します。
	 * @param roomId - ルームのID
	 * @param participantIds - マッチに参加するユーザーのIDリスト
	 * @returns 作成されたマッチ
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	// create(match: Match): Promise<Match>;
	create(roomId: number, participantIds: [number, number | null]): Promise<Match>;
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
}
