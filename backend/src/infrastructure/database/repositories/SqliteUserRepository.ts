import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { User } from "../../../domain/entities/User";
import { Database } from "better-sqlite3";

type UserRow = {
	user_id: number;
	name: string;
};

type UserAuthRow = {
	user_id: number;
	identifier: string;
    auth_type: string;
};

export class SqliteUserRepository implements IUserRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	create(name: string, identifier: string): User {
		const stmt = this.db.prepare(`
            INSERT INTO users(
            name)
            VALUES (?)`);
		const info = stmt.run(name);
        if (info.changes === 0) {
            throw new Error("Failed to create user");
        }

		const userId: number = info.lastInsertRowid as number;

		const authStmt = this.db.prepare(`INSERT INTO user_auth(
            user_id,
            identifier,
            auth_type)
            VALUES (?, ?, ?)`
		);
		authStmt.run(userId, identifier, "");
		return new User(userId, name, identifier);
	}

	// 仮 修正必要
	update(user: User): User {
        const stmt = this.db.prepare(`
            UPDATE users
            SET name = ?
            WHERE user_id = ?`);
        const info = stmt.run(user.name, user.user_id);
        if (info.changes === 0) {
            throw new Error("Failed to update user");
        }
		return new User(user.user_id, user.name, user.identifier);
	}

	// 仮 修正必要
	findById(userId: number): User | null {
		const stmt = this.db.prepare(`
            SELECT * FROM users
            WHERE user_id = ?`);
		const row = stmt.get(userId) as UserRow | undefined;
        if (!row) {
            return null;
        }

        const authStmt = this.db.prepare(`
            SELECT identifier
            FROM user_auth
            WHERE user_id = ?`);
        const authRow: UserAuthRow | undefined = authStmt.get(userId) as UserAuthRow | undefined;
        if (!authRow) {
            return null;
        }

        return new User(row.user_id, row.name, authRow.identifier);
	}

	findByIdentifier(identifier: string): User | null {
		const stmt = this.db.prepare(`
            SELECT * FROM user_auth
            WHERE identifier = ?`);
		const authRow = stmt.get(identifier) as { user_id: number; identifier: string; auth_type: string } | undefined;
        if (!authRow) {
            return null;
        }

        const userId = authRow.user_id;

        const userStmt = this.db.prepare(`
            SELECT * FROM users
            WHERE user_id = ?`);
        const userRow = userStmt.get(userId) as UserRow | undefined;
        if (!userRow) {
            return null;
        }

        return new User(userRow.user_id, userRow.name, authRow.identifier);
	}

    delete(userId: number): boolean {
        const stmt = this.db.prepare(`
            SELECT * FROM users
            WHERE user_id = ?`);
        const row = stmt.get(userId);
        if (!row) {
            return false;
        }

        const deleteStmt = this.db.prepare(`
            UPDATE users
            SET deleted_at = CURRENT_TIMESTAMP
            WHERE user_id = ?`);
        const info = deleteStmt.run(userId);

        return info.changes > 0;
    }
}
