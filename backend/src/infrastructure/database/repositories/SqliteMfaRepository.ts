import { Database } from "better-sqlite3";
import { IMfaRepository, MfaRecord } from "../../../domain/repositories/IMfaRepository";

type Row = {
	user_id: number;
	secret: string;
	enabled: 0 | 1;
	verified_at: string | null;
	fail_count: number | null;
};

// DBの列名をアプリの型へ整形
function mapRow(row: Row): MfaRecord {
	return {
		user_id: row.user_id,
		secret: row.secret,
		enabled: row.enabled === 1,
		verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
		failCount: row.fail_count ?? 0,
	};
}

type FailRow = { fail_count: number | null };

export class SqliteMfaRepository implements IMfaRepository {
	constructor(private db: Database) {}

	public async getByUserId(userId: number): Promise<MfaRecord | null> {
		const row = this.db
			.prepare(
				`
                SELECT user_id, secret, enabled, verified_at, fail_count 
                FROM user_mfa
                WHERE user_id = ?
              `
			)
			.get(userId) as Row | undefined;
		if (!row) return null;
		return mapRow(row);
	}

	public async saveSecret(userId: number, secret: string): Promise<void> {
		this.db
			.prepare(
				`
                INSERT INTO user_mfa(user_id, mfa_type, secret, enabled, fail_count)
                VALUES (?, 'totp', ?, 0, 0)
                ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret, fail_count = 0
                `
			)
			.run(userId, secret);
	}

	public async enable(userId: number): Promise<void> {
		const info = this.db
			.prepare(
				`
                UPDATE user_mfa 
                SET enabled = 1, verified_at=CURRENT_TIMESTAMP
                WHERE user_id = ?
                `
			)
			.run(userId);
		console.log("[MFA enable] userId=%s changes=%d", userId, info.changes);
	}

	public async resetFailCount(userId: number): Promise<void> {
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

	public async incrementFailCount(userId: number): Promise<number> {
		const info = this.db
			.prepare(
				`
                UPDATE user_mfa 
                SET fail_count = COALESCE(fail_count, 0) + 1 
                WHERE user_id = ?
                `
			)
			.run(userId);
		const row = this.db
			.prepare<[number], FailRow>(
				`
                SELECT fail_count
				FROM user_mfa
                WHERE user_id = ?
                `
			)
			.get(userId);
		return row?.fail_count ?? 0;
	}
}
