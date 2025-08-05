import { Match } from "../../../domain/entities/Match";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { Database } from "better-sqlite3";

export class SqliteMatchRepository implements IMatchRepository {
    private db: Database

    constructor(db: Database) {
        this.db = db;
    }

    public async create(match: Match): Promise<Match> {
        const createMatchTransaction = this.db.transaction((match: Match) => {
            const matchInsertStmt = this.db.prepare(`
                INSERT INTO matches
                    (status)
                VALUES (?)`)
            const info: any = matchInsertStmt.run(
                match.status
            );

            const matchId: number = info.lastInsertRowid;
            match.match_id = matchId;

            const matchParticipantsInsertStmt = this.db.prepare(`
                INSERT INTO match_participants(
                    user_id,
                    match_id)
                VALUES (?, ?)`);
            match.participants.forEach((participant) => {
                matchParticipantsInsertStmt.run(
                    participant.user_id,
                    matchId
                );
            });
        })
        try {
            createMatchTransaction(match);
        } catch (error) {
            throw new Error("Failed to create match");
        }
        return match;
    }

    public async update(match: Match): Promise<boolean> {
        const updateMatchTransaction = this.db.transaction((match: Match) => {
            const finishedAt: string | null = match.status === "finished" ? new Date().toISOString() : null;
            const matchUpdateStmt = this.db.prepare(`
                UPDATE matches
                SET status = ?,
                    winner_id = ?,
                    updated_at = CURRENT_TIMESTAMP,
                    finished_at = ?
                WHERE match_id = ?`);

            matchUpdateStmt.run(
                match.status,
                match.winner_id || null,
                finishedAt,
                match.match_id
            );

            if (match.status === "finished") {
                const matchParticipantsUpdateStmt = this.db.prepare(`
                    UPDATE match_participants
                    SET is_winner = ?,
                        final_score = ?
                    WHERE match_id = ? AND user_id = ?`);

                match.participants.forEach((participant) => {
                    const isWinner = participant.user_id === match.winner?.user_id ? 1 : 0;
                    matchParticipantsUpdateStmt.run(
                        isWinner,
                        isWinner && match.player1_score > match.player2_score ? match.player1_score : match.player2_score,
                        match.match_id,
                        participant.user_id
                    );
                })
            }
        });

        try {
            updateMatchTransaction(match);
        } catch (error) {
            throw new Error("Failed to update match");
        }
        return true;
    }


    public async findById(matchId: number): Promise<Match | null> {
        return null; // 実装は後で行う
    }

    public async findHistoryByUserId(userId: number): Promise<Match[]> {
        return []; // 実装は後で行う
    }
}