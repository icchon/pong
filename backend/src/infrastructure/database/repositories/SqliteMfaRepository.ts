import { Database } from "better-sqlite3";
import { IMfaRepository, MfaRecord } from "../../../domain/repositories/IMfaRepository";

export class SqliteMfaRepository implements IMfaRepository {
  constructor(private db: Database) {}

  getByUserId(userId: number): MfaRecord | null {
    const row = this.db.prepare(`
                SELECT user_id, secret, enabled 
                FROM user_mfa
                WHERE user_id = ?
              `).get(userId) as { user_id: number; secret: string; enabled: number } | undefined;
              if (!row)
                  return null;
              return { user_id: row.user_id, secret: row.secret, enabled: !!row.enabled };
  }

  saveSecret(userId: number, secret: string): void {
    this.db.prepare(`
                INSERT INTO user_mfa(user_id, secret, enabled)
                VALUES (?, ?, 0)
                ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret, enabled=0, updated_at=CURRENT_TIMESTAMP
                `).run(userId, secret);
  }

  enable(userId: number): void {
    this.db.prepare(`
                UPDATE user_mfa 
                SET enabled = 1, updated_at=CURRENT_TIMESTAMP
                WHERE user_id = ?
                `).run(userId);
  }
}