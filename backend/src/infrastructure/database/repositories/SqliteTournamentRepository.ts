import { Tournament } from "../../../domain/entities/Tournament";
import { TournamentMatch } from "../../../domain/entities/TournamentMatch";
import { Status } from "../../../domain/entities/Room";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { Database } from "better-sqlite3";

type TournamentRow = {
	tournament_id: number;
	room_id: number;
	winner_id: number | null;
	name: string;
	participants: number;
	status: Status;
	created_at: Date;
	updated_at: Date;
	finished_at: Date | null;
};

export class SqliteTournamentRepository implements ITournamentRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async create(roomId: number, participants: number[]): Promise<Tournament> {
		const tournamentInsertStmt = this.db.prepare(`
            INSERT INTO tournaments (
                room_id,
                winner_id,
                name,
                participants,
                status)
            VALUES (?, ?, ?, ?, ?)`);

		const tournamentInsertInfo = tournamentInsertStmt.run(
			roomId,
			null, // winner_idは初期状態ではnull
			"Tournament", // (仮)トーナメント名はゲームタイプを使用
			4, // 最大参加者数を4人固定
			"waiting" // 初期状態は"waiting"
		);

		const findTournamentStmt = this.db.prepare(`
            SELECT
                *
            FROM
                tournaments
            WHERE
                tournament_id = ?
        `);

		const newTournament: TournamentRow = findTournamentStmt.get(
			tournamentInsertInfo.lastInsertRowid
		) as TournamentRow;

		const participantObjects = participants.map((id) => ({ user_id: id }));
		return Tournament.toInstance(newTournament, participantObjects) as Tournament;
	}

	public async update(tournament: Tournament): Promise<void> {
		console.log(`[SqliteTournamentRepository] Updating tournament ${tournament.tournament_id}`);
		console.log(
			`[SqliteTournamentRepository] Tournament values - winner_id: ${tournament.winner_id}, status: ${tournament.status}, finished_at: ${tournament.finished_at}`
		);

		const tournamentUpdateStmt = this.db.prepare(`
            UPDATE
                tournaments
            SET
                winner_id = ?,
                status = ?,
                updated_at = ?,
                finished_at = ?
            WHERE
                tournament_id = ?
        `);

		const result = tournamentUpdateStmt.run(
			tournament.winner_id,
			tournament.status,
			tournament.updated_at ? tournament.updated_at.toISOString() : null,
			tournament.finished_at ? tournament.finished_at.toISOString() : null,
			tournament.tournament_id
		);

		console.log(
			`[SqliteTournamentRepository] Update result - changes: ${result.changes}, lastInsertRowid: ${result.lastInsertRowid}`
		);

		if (result.changes > 0) {
			return;
		}

		throw new Error("Failed to update tournament");
	}

	public async findById(roomId: number, tournamentId: number): Promise<Tournament | null> {
		const tournamentFindStmt = this.db.prepare(`
            SELECT
                *
            FROM
                tournaments
            WHERE
                tournament_id = ?
        `);

		const tournamentRow: TournamentRow | null = tournamentFindStmt.get(
			tournamentId
		) as TournamentRow;
		if (!tournamentRow) {
			return null;
		}

		const participantFindStmt = this.db.prepare(`
            SELECT
                user_id
            FROM
                room_participants
            WHERE
                room_id = ?
        `);

		const participantRows = participantFindStmt.pluck().all(roomId) as number[];

		return Tournament.toInstance(tournamentRow, participantRows);
	}

	/**
	 * 以下はTournamentMatchに関するメソッド
	 */

	public async addTournamentMatch(tournamentMatch: TournamentMatch): Promise<void> {
		const tournamentMatchInsertStmt = this.db.prepare(`
            INSERT INTO tournament_matches (
                tournament_id,
                match_id,
                round_number,
                match_order_in_round,
                is_bye
            )
            VALUES (?, ?, ?, ?, ?)
        `);

		const result = tournamentMatchInsertStmt.run(
			tournamentMatch.tournament_id,
			tournamentMatch.match_id,
			tournamentMatch.round_number,
			tournamentMatch.match_order_in_round,
			tournamentMatch.is_bye ? 1 : 0
		);

		if (result.changes > 0) {
			return;
		}

		throw new Error("Failed to add tournament match");
	}

	public async findTournamentMatchByMatchId(matchId: number): Promise<TournamentMatch | null> {
		const tournamentMatchFindStmt = this.db.prepare(`
            SELECT
                *
            FROM
                tournament_matches
            WHERE
                match_id = ?
        `);

		const tournamentMatchRow: TournamentRow | null = tournamentMatchFindStmt.get(
			matchId
		) as TournamentRow;

		return TournamentMatch.toInstance(tournamentMatchRow);
	}

	public async findTournamentMatchByOrder(
		tournamentId: number,
		roundNumber: number,
		matchOrderInRound: number
	): Promise<TournamentMatch | null> {
		const tournamentMatchFindStmt = this.db.prepare(`
            SELECT
                *
            FROM
                tournament_matches
            WHERE
                tournament_id = ?
                AND round_number = ?
                AND match_order_in_round = ?
        `);

		const tournamentMatchRow: TournamentRow | null = tournamentMatchFindStmt.get(
			tournamentId,
			roundNumber,
			matchOrderInRound
		) as TournamentRow;

		return TournamentMatch.toInstance(tournamentMatchRow);
	}

	public async findTournamentMatchesByTournamentId(
		tournamentId: number
	): Promise<TournamentMatch[]> {
		const tournamentMatchesFindStmt = this.db.prepare(`
			SELECT
				*
			FROM
				tournament_matches
			WHERE
				tournament_id = ?
			ORDER BY
				round_number ASC,
				match_order_in_round ASC
		`);

		const tournamentMatchRows = tournamentMatchesFindStmt.all(tournamentId) as any[];
		return tournamentMatchRows
			.map((row) => TournamentMatch.toInstance(row))
			.filter((match): match is TournamentMatch => match !== null);
	}
}
