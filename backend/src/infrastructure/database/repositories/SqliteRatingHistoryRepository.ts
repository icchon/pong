import { Database } from "better-sqlite3";
import { RatingHistory } from "../../../domain/entities/RatingHistory";
import { UserGameStats } from "../../../domain/entities/UserGameStats";
import { IRatingHistoryRepository } from "../../../domain/repositories/IRatingHistoryRepository";

export class SqliteRatingHistoryRepository implements IRatingHistoryRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async create(userGameStats: UserGameStats, matchId: number): Promise<RatingHistory> {
		// 新しいレコードを作成
		const createStmt = this.db.prepare(`
            INSERT INTO rating_history (
                user_id,
                game_type,
                rating,
                match_id
            ) VALUES (?, ?, ?, ?)
        `);
		createStmt.run(
			userGameStats.userId,
			userGameStats.gameType,
			userGameStats.currentRating,
			matchId
		);

		// 作成されたレコードを取得
		const newHistoryRow = this.db
			.prepare(
				`
            SELECT
                *
            FROM
                rating_history
            WHERE
                user_id = ?
                AND match_id = ?
        `
			)
			.get(userGameStats.userId, matchId);

		if (!newHistoryRow) throw new Error("Failed to retrieve new history row");

		// インスタンス化して返す
		return RatingHistory.toInstance(newHistoryRow)!;
	}

	public async findHistorysByUserId(
		userId: number,
		gameType: string,
		limit: number,
		offset: number
	): Promise<RatingHistory[] | null> {
		// ユーザーのレーティング履歴を取得
		const historyRows = this.db
			.prepare(
				`
            SELECT
                *
            FROM
                rating_history
            WHERE
                user_id = ?
                AND game_type = ?
            LIMIT ? OFFSET ?
        `
			)
			.all(userId, gameType, limit, offset);

		if (!historyRows || historyRows.length === 0) {
			return null;
		}

		// インスタンス化して返す
		const histories = historyRows
			.map((row: any) => RatingHistory.toInstance(row))
			.filter((history: any): history is RatingHistory => history !== null);

		return histories.length > 0 ? histories : null;
	}

	public async findRatingByUserId(userId: number, gameType: string): Promise<{ rating: number, date: string }[] | null> {
		// ユーザーの全てのレーティングを取得
		const rows = this.db
			.prepare(
				`
            SELECT
                rating,
                created_at
            FROM
                rating_history
            WHERE
                user_id = ?
                AND game_type = ?
        `
			)
			.all(userId, gameType);

		if (!rows || rows.length === 0) {
			return null;
		}

		return rows.map((row: any) => ({
			rating: row.rating,
			date: row.created_at
		}));
	}
}
