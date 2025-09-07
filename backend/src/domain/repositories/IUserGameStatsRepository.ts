import { UserGameStats } from "../entities/UserGameStats";

export interface IUserGameStatsRepository {
	/**
	 * ユーザのゲーム統計を検索または新規作成する
	 * @param userId - ユーザーのID
	 * @param gameType - ゲームの種類
	 * @returns 作成されたゲーム統計
	 */
	findOrCreate(userId: number, gameType: string): Promise<UserGameStats>;
	/**
	 * ゲーム統計を更新する
	 * @param userGameStats - 更新するゲーム統計情報
	 */
	update(userGameStats: UserGameStats): Promise<void>;
}
