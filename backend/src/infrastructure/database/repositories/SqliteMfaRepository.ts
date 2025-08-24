import { Database } from "better-sqlite3";
import { IMfaRepository, MfaRecord } from "../../../domain/repositories/IMfaRepository";

export class SqliteMfaRepository implements IMfaRepository {
	constructor(private db: Database) {}

	async getByUserId(userId: number): Promise<MfaRecord | null> {
		const row = this.db
			.prepare(
				`
                SELECT user_id, secret, enabled, verified_at, fail_count 
                FROM user_mfa
                WHERE user_id = ?
              `
			)
			.get(userId) as any | undefined;
		if (!row) return null;
		return { user_id: row.user_id, secret: row.secret, enabled: !!row.enabled, verifiedAt: row.verified_at ? new Date(row.verified_at) : null, failCount: row.fail_count ?? 0, };
	}

	async saveSecret(userId: number, secret: string): Promise<void> {
		this.db
			.prepare(
				`
                INSERT INTO user_mfa(user_id, secret, enabled, fail_count)
                VALUES (?, ?, 0, 0)
                ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret, enabled=0, fail_count = 0
                `
			)
			.run(userId, secret);
	}

	async enable(userId: number): Promise<void> {
		this.db
			.prepare(
				`
                UPDATE user_mfa 
                SET enabled = 1, updated_at=CURRENT_TIMESTAMP
                WHERE user_id = ?
                `
			)
			.run(userId);
	}

	async resetFailCount(userId: number): Promise<void> {
		this.db
			.prepare(
				`
                UPDATE user_mfa 
                SET fail_count = 0
                WHERE user_id = ?
                `
			)
			.run(userId);
	}

	async incrementFailCount(userId: number): Promise<number> {
		const info = this.db.prepare(
				`
                UPDATE user_mfa 
                SET fail_count = COALESCE(fail_count, 0) + 1 
                WHERE user_id = ?
                `
			)
			.run(userId);
		const row = this.db.prepare(
				`
                SELECT fail_count
				FROM user_mfa
                WHERE user_id = ?
                `
			)
			.get(userId) as any;
		return row?.fail_count ?? 0;
	}
}
