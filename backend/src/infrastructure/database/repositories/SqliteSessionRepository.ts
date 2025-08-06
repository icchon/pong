import { Database } from "better-sqlite3";
import { ISessionRepository } from "../../../domain/repositories/ISessionRepository";

export class SqliteSessionRepository implements ISessionRepository {
    constructor(private db: Database) {}

    async saveSession(sessionId: string, userId: number, refreshToken: string, expiresAt: Date): Promise<void> {
        const stmt = this.db.prepare('INSERT INTO user_sessions (session_id, user_id, refresh_token, expires_at) VALUES (@session_id, @user_id, @refresh_token, @expires_at)');
        stmt.run({session_id: sessionId,
            user_id: userId, 
            refresh_token: refreshToken, 
            expires_at: expiresAt.toISOString(),});
    }
}

// stmt.run({(session_id: sessionId,
//             user_id: userId, 
//             refresh_token: refreshToken, 
//             expires_at: expiresAt.toISOString(),)});