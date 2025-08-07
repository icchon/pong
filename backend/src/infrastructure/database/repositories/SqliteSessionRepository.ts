import { Database } from "better-sqlite3";
import { ISessionRepository } from "../../../domain/repositories/ISessionRepository";
import { Session } from "../../../domain/entities/Session";

export class SqliteSessionRepository implements ISessionRepository {
    constructor(private db: Database) {}

    async saveSession(sessionId: string, userId: number, refreshToken: string, expiresAt: Date): Promise<void> {
        const stmt = this.db.prepare('INSERT INTO user_sessions (session_id, user_id, refresh_token, expires_at) VALUES (@session_id, @user_id, @refresh_token, @expires_at)');
        stmt.run({session_id: sessionId,
            user_id: userId, 
            refresh_token: refreshToken, 
            expires_at: expiresAt.toISOString(),});
    }

    async deleteSessionById(sessionId: string): Promise<void> {
        const stmt = this.db.prepare('DELETE FROM user_sessions WHERE session_id = ?');
        stmt.run(sessionId);
    }

    async findByRefreshToken(refreshToken: string): Promise<Session | null> {
        const row = this.db.prepare('SELECT session_id, user_id, refresh_token, expires_at FROM user_sessions WHERE refresh_token = ?')
        .get(refreshToken) as | {
            session_id: string;
            user_id: number;
            refresh_token: string;
            expires_at: string;
        } | undefined;

        if (!row) {
            return null;
        }

        return new Session (
            row.session_id,
            row.user_id,
            row.refresh_token,
            new Date(row.expires_at)
        );
    }
}

// stmt.run({(session_id: sessionId,
//             user_id: userId, 
//             refresh_token: refreshToken, 
//             expires_at: expiresAt.toISOString(),)});