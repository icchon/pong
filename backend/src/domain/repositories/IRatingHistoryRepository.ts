import { RatingHistory } from "../entities/RatingHistory";
import { UserGameStats } from "../entities/UserGameStats";

export interface IRatingHistoryRepository {
	/**
	 * レートヒストリーを新規作成する
	 * @param userId - ユーザーのID
	 * @param gameType - ゲームの種類
	 * @param rating - レーティング
	 * @param match_id - マッチのID
	 * @returns 作成されたレートヒストリー
	 */
	create(userGameStats: UserGameStats, matchId: number): Promise<RatingHistory>;
	/**
	 * ユーザーに紐づくレートヒストリー情報を検索する
	 * @param userId - 検索するユーザーの識別子
	 * @param limit - 取得するレートヒストリー情報の最大件数
	 * @param offset - 取得開始位置
	 * @returns ユーザーに紐づくレートヒストリー情報の配列
	 */
	findHistorysByUserId(
		userId: number,
		gameType: string,
		limit: number,
		offset: number
	): Promise<RatingHistory[] | null>;
	/**
	 * 特定のユーザのスコア履歴を取得する
	 * @param userId
	 * @param gameType
	 * @returns スコア履歴
	 */
	findRatingByUserId(
		userId: number,
		gameType: string
	): Promise<{ rating: number; date: string }[]>;
}
