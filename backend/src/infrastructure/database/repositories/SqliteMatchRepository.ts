import { Match } from "../../../domain/entities/Match";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { Database } from "better-sqlite3";
import logger from "../../logging/logging";

type MatchRow = {
	match_id: number;
	room_id: number;
	status: string;
	winner_id: number | null;
	created_at: Date;
	updated_at: Date;
	finished_at: Date | null;
};

export class SqliteMatchRepository implements IMatchRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async create(roomId: number, participantIds: [number, number | null]): Promise<Match> {
		const createMatchTransaction = this.db.transaction(
			(roomId: number, participantIds: [number, number | null]) => {
				// db上に新規matchの作成
				const matchInsertStmt = this.db.prepare(`
                INSERT INTO matches(
                room_id,
                status)
                VALUES (?, ?)`);
				const info: any = matchInsertStmt.run(roomId, "waiting");

				// マッチの情報を取得
				const newMatchStmt = this.db.prepare(`
                SELECT
                    *
                FROM
                    matches
                WHERE
                    match_id = ?`);
				const matchRow = newMatchStmt.get(info.lastInsertRowid) as MatchRow;

				// マッチ参加者の情報を登録
				const participantsInsertStmt = this.db.prepare(`
                INSERT INTO match_participants(
                    user_id,
                    match_id,
                    is_ready,
                    is_winner,
                    final_score
                )
                VALUES (?, ?, ?, ?, ?)`);
				participantIds.forEach((participant) => {
					if (participant !== null) {
						participantsInsertStmt.run(
							participant,
							info.lastInsertRowid,
							0,
							null,
							null
						);
					}
				});

				// Matchエンティティを生成して返す
				return Match.toInstance(matchRow, participantIds) as Match;
			}
		);
		try {
			return createMatchTransaction(roomId, participantIds);
		} catch (error) {
			console.error(
				`[SqliteMatchRepository] Error creating match for room ${roomId}:`,
				error
			);
			throw new Error(
				`Failed to create match: ${error instanceof Error ? error.message : String(error)}`
			);
		}
	}

	public async update(match: Match): Promise<boolean> {
		const updateMatchTransaction = this.db.transaction((match: Match) => {
			// マッチのステータスを更新
			const matchUpdateStmt = this.db.prepare(`
                UPDATE
                    matches
                SET
                    status = ?,
                    winner_id = ?,
                    updated_at = ?,
                    finished_at = ?
                WHERE
                    match_id = ?`);
			matchUpdateStmt.run(
				match.status,
				match.winner_id,
				match.updated_at ? match.updated_at.toISOString() : null,
				match.finished_at ? match.finished_at.toISOString() : null,
				match.match_id
			);

			// マッチ参加者のスコアを更新
			if (match.status === "finished") {
				const matchParticipantsUpdateStmt = this.db.prepare(`
                    UPDATE match_participants
                    SET is_winner = ?,
                        final_score = ?
                    WHERE match_id = ? AND user_id = ?`);

				match.participant_ids.forEach((participant, index) => {
					const isWinner = participant === match.winner_id ? 1 : 0;
					const finalScore = index === 0 ? match.player1_score : match.player2_score;
					matchParticipantsUpdateStmt.run(
						isWinner,
						finalScore,
						match.match_id,
						participant
					);
				});
			}
		});

		try {
			updateMatchTransaction(match);
		} catch (error) {
			logger.error(`[SqliteMatchRepository] Update error details:`, error);
			logger.error(`[SqliteMatchRepository] Match data:`, {
				match_id: match.match_id,
				status: match.status,
				winner_id: match.winner_id,
				participant_ids: match.participant_ids,
				player1_score: match.player1_score,
				player2_score: match.player2_score,
			});
			throw new Error(
				`Failed to update match: ${error instanceof Error ? error.message : String(error)}`
			);
		}
		return true;
	}

	public async findById(matchId: number): Promise<Match | null> {
		// マッチIDでマッチを検索
		const matchStmt = this.db.prepare(`
            SELECT
                *
            FROM
                matches
            WHERE
                match_id = ?`);
		const matchRow = matchStmt.get(matchId) as MatchRow;
		if (!matchRow) {
			return null;
		}

		// マッチ参加者のIDを取得
		const findParticipantsStmt = this.db
			.prepare(
				`
            SELECT
                user_id
            FROM
                match_participants
            WHERE
                match_id = ?`
			)
			.pluck();
		const participantsIds = findParticipantsStmt.all(matchRow.match_id) as number[];

		// Matchエンティティを生成して返す
		return Match.toInstance(matchRow, participantsIds);
	}

	public async findByRoomId(roomId: number): Promise<Match[]> {
		// ルームIDでマッチを検索
		const matchStmt = this.db.prepare(`
            SELECT
                *
            FROM
                matches
            WHERE
                room_id = ?
            ORDER BY created_at DESC`);
		const matchRows = matchStmt.all(roomId) as MatchRow[];

		if (matchRows.length === 0) {
			return [];
		}

		// 各マッチの参加者IDを取得し、Matchエンティティを構築する
		const getParticipantsStmt = this.db
			.prepare(
				`
            SELECT
                user_id
            FROM
                match_participants
            WHERE
                match_id = ?
        `
			)
			.pluck();

		const matches = matchRows
			.map((row) => {
				const participantIds = getParticipantsStmt.all(row.match_id) as number[];
				return Match.toInstance(row, participantIds);
			})
			.filter((match): match is Match => match !== null);

		return matches;
	}

	public async paginate(
		userId: number,
		gameType: string,
		page: number,
		limit: number
	): Promise<{ matches: Match[]; totalMatches: number }> {
		const offset = (page - 1) * limit;

		try {
			// 1. 総マッチ数を取得する
			const totalMatchesStmt = this.db.prepare(`
                SELECT
                    COUNT(DISTINCT m.match_id) as total
                FROM
                    matches AS m
                INNER JOIN
                    rooms AS r ON m.room_id = r.room_id
                INNER JOIN
                    match_participants AS mp ON m.match_id = mp.match_id
                WHERE
                    mp.user_id = ?
                    AND r.game_type = ?
                    AND m.status = 'finished'
            `);
			const totalResult = totalMatchesStmt.get(userId, gameType) as { total: number };
			const totalMatches = totalResult.total;

			if (totalMatches === 0) {
				return { matches: [], totalMatches: 0 };
			}

			// 2. ページ指定で試合データを取得する
			const matchesStmt = this.db.prepare(`
                SELECT
                    m.*
                FROM
                    matches AS m
                INNER JOIN
                    rooms AS r ON m.room_id = r.room_id
                INNER JOIN
                    match_participants AS mp ON m.match_id = mp.match_id
                WHERE
                    mp.user_id = ?
                    AND r.game_type = ?
                    AND m.status = 'finished'
                ORDER BY
                    m.finished_at DESC
                LIMIT ? OFFSET ?
            `);
			const matchRows = matchesStmt.all(userId, gameType, limit, offset);

			// 3. 各マッチの参加者情報（スコア、レーティング含む）を取得し、Matchエンティティを構築する
			const getParticipantsInfoStmt = this.db.prepare(`
				SELECT
					mp.user_id,
					mp.final_score,
					rh.rating
				FROM
					match_participants AS mp
				LEFT JOIN
					rating_history AS rh ON mp.user_id = rh.user_id AND mp.match_id = rh.match_id
				WHERE
					mp.match_id = ?
			`);

			const matches = matchRows
				.map((row: any) => {
					const participantsInfo = getParticipantsInfoStmt.all(row.match_id) as {
						user_id: number;
						final_score: number | null;
						rating: number | null;
					}[];

					if (participantsInfo.length === 0) {
						return null;
					}

					const participantIds = participantsInfo.map((p) => p.user_id);
					const match = Match.toInstance(row, participantIds);

					if (match) {
						const player1Info = participantsInfo.find(
							(p) => p.user_id === match.participant_ids[0]
						);
						const player2Info = participantsInfo.find(
							(p) => p.user_id === match.participant_ids[1]
						);

						match.player1_score = player1Info?.final_score ?? null;
						match.player2_score = player2Info?.final_score ?? null;
						match.player1_rating_after = player1Info?.rating ?? null;
						match.player2_rating_after = player2Info?.rating ?? null;
					}
					return match;
				})
				.filter((match): match is Match => match !== null); // nullを除外

			return { matches, totalMatches };
		} catch (error) {
			throw new Error("Failed to paginate matches");
		}
	}

	public async setMatchParticipantReady(
		matchId: number,
		userId: number,
		isReady: boolean
	): Promise<boolean> {
		try {
			const updateStmt = this.db.prepare(`
				UPDATE match_participants
				SET is_ready = ?
				WHERE match_id = ? AND user_id = ?
			`);

			const result = updateStmt.run(isReady ? 1 : 0, matchId, userId);
			return result.changes > 0;
		} catch (error) {
			throw new Error(`Failed to set match participant ready state: ${error}`);
		}
	}

	public async getMatchParticipantReadyStates(matchId: number): Promise<Map<number, boolean>> {
		try {
			const selectStmt = this.db.prepare(`
				SELECT user_id, is_ready
				FROM match_participants
				WHERE match_id = ?
			`);

			const rows = selectStmt.all(matchId) as Array<{ user_id: number; is_ready: number }>;
			const readyStates = new Map<number, boolean>();

			for (const row of rows) {
				readyStates.set(row.user_id, row.is_ready === 1);
			}

			return readyStates;
		} catch (error) {
			throw new Error(`Failed to get match participant ready states: ${error}`);
		}
	}

	public async addParticipant(matchId: number, userId: number): Promise<boolean> {
		try {
			// 既に参加者として存在するかチェック
			const checkStmt = this.db.prepare(`
				SELECT COUNT(*) as count
				FROM match_participants
				WHERE match_id = ? AND user_id = ?
			`);
			const result = checkStmt.get(matchId, userId) as { count: number };

			if (result.count > 0) {
				// 既に参加している場合はtrueを返す（重複追加は成功とみなす）
				return true;
			}

			// 新規参加者として追加
			const insertStmt = this.db.prepare(`
				INSERT INTO match_participants (
					user_id,
					match_id,
					is_winner,
					final_score,
					is_ready
				)
				VALUES (?, ?, ?, ?, ?)
			`);

			const insertResult = insertStmt.run(userId, matchId, 0, 0, 0);
			return insertResult.changes > 0;
		} catch (error) {
			throw new Error(`Failed to add participant to match: ${error}`);
		}
	}
}
