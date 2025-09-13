import { Database } from "better-sqlite3";
import { UserGameStats } from "../../../domain/entities/UserGameStats";
import logger from "../../logging/logging";
import { IUserGameStatsRepository } from "../../../domain/repositories/IUserGameStatsRepository";

export class SqliteUserGameStatsRepository implements IUserGameStatsRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async findOrCreate(userId: number, gameType: string): Promise<UserGameStats> {
		const findOrCreateTransaction = this.db.transaction((userId: number, gameType: string) => {
			// 既存のレコードを検索
			const existingStmt = this.db.prepare(`
                SELECT * FROM user_game_stats
                WHERE user_id = ? AND game_type = ?
            `);
			const existingRow = existingStmt.get(userId, gameType);
			if (existingRow) {
				return UserGameStats.toInstance(existingRow) as UserGameStats;
			}

			// 新しいレコードを作成
			const createStmt = this.db.prepare(`
                INSERT INTO user_game_stats (user_id, game_type)
                VALUES (?, ?)
            `);
			createStmt.run(userId, gameType);

			// 作成されたレコードを取得
			const newStatsRow = this.db
				.prepare(
					`
                SELECT * FROM user_game_stats
                WHERE user_id = ? AND game_type = ?
            `
				)
				.get(userId, gameType);
			if (!newStatsRow) {
				throw new Error("Failed to retrieve new user game stats");
			}

			// 作成されたレコードをインスタンス化して返す
			return UserGameStats.toInstance(newStatsRow) as UserGameStats;
		});

		try {
			return findOrCreateTransaction(userId, gameType);
		} catch (error) {
			logger.error("Error finding or creating user game stats:", error);
			throw new Error("Failed to find or create user game stats");
		}
	}

	public async update(userGameStats: UserGameStats): Promise<void> {
		// UserGameStatsを更新する
		const stmt = this.db.prepare(`
            UPDATE user_game_stats
            SET
                current_rating = ?,
                highest_rating = ?,
                total_wins = ?,
                total_losses = ?,
                last_played_at = ?,
                updated_at = ?
            WHERE
                user_id = ? AND game_type = ?
        `);
		const result = stmt.run(
			userGameStats.currentRating,
			userGameStats.highestRating,
			userGameStats.totalWins,
			userGameStats.totalLosses,
			userGameStats.lastPlayedAt,
			userGameStats.updatedAt,
			userGameStats.userId,
			userGameStats.gameType
		);
		if (result.changes === 0) {
			throw new Error("Failed to update user game stats");
		}
	}
}
