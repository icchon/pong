import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { User } from "../../../domain/entities/User";
import { Database } from "better-sqlite3";

type UserRow = {
	user_id: number;
	name: string;
	created_at: Date;
	updated_at: Date;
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

	public async create(name: string, identifier: string): Promise<User> {
        const createUserTransaction = this.db.transaction((name: string, identifier: string) => {
            // ユーザーを作成
            const stmt = this.db.prepare(`
                INSERT INTO users(
                name)
                VALUES (?)`);
            const info = stmt.run(name);
            if (info.changes === 0) {
                throw new Error("Failed to create user");
            }
            const userId: number = info.lastInsertRowid as number;
    
            // 作成されたユーザの識別子を登録
            const authStmt = this.db.prepare(`INSERT INTO user_auth(
                user_id,
                identifier,
                auth_type)
                VALUES (?, ?, ?)`
            );
            authStmt.run(userId, identifier, "");

            // 作成されたユーザの情報を取得
            const newUserStmt = this.db.prepare(`
                SELECT u.user_id, u.name, u.created_at, u.updated_at, ua.identifier
                FROM users u
                JOIN user_auth ua ON u.user_id = ua.user_id
                WHERE u.user_id = ?`);
            const newUserRow = newUserStmt.get(userId) as UserRow & { identifier: string };

            // ユーザーエンティティを生成して返す
            return new User(
                newUserRow.user_id,
                newUserRow.name,
                newUserRow.created_at,
                newUserRow.updated_at,
                newUserRow.identifier
            );
        });

        try {
			return createUserTransaction(name, identifier);
		} catch (error) {
			console.error("Error creating user:", error);
			throw new Error("Failed to create user");
		}
    }


	// 仮 修正必要
	public async update(user: User): Promise<boolean> {
        const stmt = this.db.prepare(`
            UPDATE users
            SET name = ?
            WHERE user_id = ?`);
        const info = stmt.run(user.name, user.user_id);
        if (info.changes === 0) {
            console.error("User not found or no changes made");
            return false;
        }
		return true;
	}

	public async findById(userId: number): Promise<User | null> {
        const findByIdTransaction = this.db.transaction((userId: number) => {
            // ユーザーIDでユーザーを検索
            const stmt = this.db.prepare(`
                SELECT *
                FROM users
                WHERE user_id = ?`);
            const existUserRow = stmt.get(userId) as UserRow | undefined;
            if (!existUserRow) {
                throw new Error("User not found");
            }

            // ユーザーの識別子を取得
            const authStmt = this.db.prepare(`
                SELECT identifier
                FROM user_auth
                WHERE user_id = ?`);
            const authRow: UserAuthRow | undefined = authStmt.get(userId) as UserAuthRow | undefined;
            if (!authRow) {
                throw new Error("User authentication not found");
            }

            // ユーザーエンティティを生成して返す
            return new User(
                existUserRow.user_id,
                existUserRow.name,
                existUserRow.created_at,
                existUserRow.updated_at,
                authRow.identifier);
        });

        try {
            return findByIdTransaction(userId);
        } catch (error) {
            console.error("Error finding user by ID:", error);
            return null;
        }
	}

	public async findByIdentifier(identifier: string): Promise<User | null> {
        const findByIdentifierTransaction = this.db.transaction((identifier: string) => {
            // 識別子でユーザーを検索
            const stmt = this.db.prepare(`
                SELECT *
                FROM user_auth
                WHERE identifier = ?`);
            const existAuthRow = stmt.get(identifier) as { user_id: number; identifier: string; auth_type: string } | undefined;
            if (!existAuthRow) {
                throw new Error("User authentication not found");
            }

            const userId = existAuthRow.user_id;
            // ユーザーIDでユーザーを検索
            const userStmt = this.db.prepare(`
                SELECT *
                FROM users
                WHERE user_id = ?`);
            const userRow = userStmt.get(userId) as UserRow | undefined;
            if (!userRow) {
                throw new Error("User not found");
            }

            // ユーザーエンティティを生成して返す
            return new User(
                userRow.user_id,
                userRow.name,
                userRow.created_at,
                userRow.updated_at,
                existAuthRow.identifier);
        });

        try {
            return findByIdentifierTransaction(identifier);
        } catch (error) {
            console.error("Error finding user by identifier:", error);
            return null;
        }
	}

    public async delete(userId: number): Promise<boolean> {
        const userDeleteTransaction = this.db.transaction((userId: number) => {
            // ユーザーIDでユーザーを検索
            const stmt = this.db.prepare(`
                SELECT *
                FROM users
                WHERE user_id = ?`);
            const row = stmt.get(userId);
            if (!row) {
                throw new Error("User not found");
            }
            // ユーザーを論理削除
            const deleteStmt = this.db.prepare(`
                UPDATE users
                SET is_deleted = 1
                WHERE user_id = ?`);
            const info = deleteStmt.run(userId);
    
            return info.changes > 0;
        });

        try {
            return userDeleteTransaction(userId);
        } catch (error) {
            console.error("Error deleting user:", error);
            return false;
        }
    }
}
