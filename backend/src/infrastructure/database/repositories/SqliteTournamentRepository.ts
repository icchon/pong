import { Tournament } from "../../../domain/entities/Tournament";
import { TournamentMatch } from "../../../domain/entities/TournamentMatch";
import { Status } from "../../../domain/entities/Room";
import { ITournamentRepository, TournamentMatchWithDetails } from "../../../domain/repositories/ITournamentRepository";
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
			participants.length, // 参加者数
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

		return Tournament.toInstance(newTournament, participants) as Tournament;
	}

	public async update(tournament: Tournament): Promise<void> {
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
			tournament.updated_at, // 引数じゃない方が良いかも
			tournament.finished_at,
			tournament.tournament_id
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

	public async findByRoomId(roomId: number): Promise<Tournament | null> {
		const tournamentFindStmt = this.db.prepare(`
            SELECT
                *
            FROM
                tournaments
            WHERE
                room_id = ?
        `);

		const tournamentRow: TournamentRow | null = tournamentFindStmt.get(
			roomId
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
			tournamentMatch.is_bye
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

	public async getAllMatchesForTournament(tournamentId: number): Promise<TournamentMatchWithDetails[] | null> {
		const matchesStmt = this.db.prepare(`
			SELECT 
				m.*,
				tm.round_number,
				tm.match_order_in_round,
				tm.is_bye
			FROM matches m
			JOIN tournament_matches tm ON m.match_id = tm.match_id
			WHERE tm.tournament_id = ?
			ORDER BY tm.round_number, tm.match_order_in_round
		`);

		const matchRows = matchesStmt.all(tournamentId) as (TournamentRow & {
			round_number: number;
			match_order_in_round: number;
			is_bye: boolean;
			match_id: number;
			room_id: number;
			status: string;
			winner_id: number | null;
			created_at: Date;
			updated_at: Date;
			finished_at: Date | null;
			player1_score: number;
			player2_score: number;
			is_finished: boolean;
		})[];
		
		if (!matchRows || matchRows.length === 0) {
			return null;
		}

		// 各マッチの参加者IDを取得
		const matchesWithParticipants = await Promise.all(
			matchRows.map(async (matchRow): Promise<TournamentMatchWithDetails> => {
				const participantsStmt = this.db.prepare(`
					SELECT user_id 
					FROM match_participants 
					WHERE match_id = ?
				`);
				const participants = participantsStmt.all(matchRow.match_id) as { user_id: number }[];
				
				return {
					match_id: matchRow.match_id,
					room_id: matchRow.room_id,
					status: matchRow.status,
					winner_id: matchRow.winner_id,
					created_at: matchRow.created_at,
					updated_at: matchRow.updated_at,
					finished_at: matchRow.finished_at,
					participant_ids: participants.map(p => p.user_id),
					player1_score: matchRow.player1_score || 0,
					player2_score: matchRow.player2_score || 0,
					is_finished: matchRow.is_finished || false,
					round_number: matchRow.round_number,
					match_order_in_round: matchRow.match_order_in_round,
					is_bye: Boolean(matchRow.is_bye),
					isFinished: () => matchRow.status === "finished"
				};
			})
		);

		return matchesWithParticipants;
	}
}
