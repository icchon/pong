import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { User } from "../../../domain/entities/User";
import { Database } from "better-sqlite3";

type UserRow = {
    user_id: number;
    name: string;
}

type UserAuthRow = {
    user_id: number;
    identifier: string;
}


export class SqliteUserRepository implements IUserRepository {
    private db: Database;

    constructor(db: Database) {
        this.db = db;
    }

    create(user: User): User {
        const stmt = this.db.prepare("INSERT INTO users (name) VALUES (@name)");
        const info = stmt.run({ name: user.name });
        const userID = info.lastInsertRowid;
        const authStmt = this.db.prepare("INSERT INTO user_auth (user_id, identifier, auth_type) VALUES (?, ?, ?)");
        authStmt.run(userID, user.identifier, user.auth_type || "default");
        return new User(Number(info.lastInsertRowid), user.identifier, user.name);
    }

    // 仮
    update(user: User): User {
        return new User(user.user_id, user.identifier, user.name);
    }

    // 仮
    findById(userId: number): User | null {
        const stmt = this.db.prepare("SELECT * FROM users WHERE user_id = ?");
        const row = stmt.get(userId) as UserRow | undefined;
        if (row) {
            const authStmt = this.db.prepare("SELECT identifier FROM user_auth WHERE user_id = ?");
            const authRow = authStmt.get(userId) as UserAuthRow | undefined;
            if (authRow) {
                return new User(row.user_id, authRow.identifier, row.name);
            }
        }
        return null;
    }

    findByIdentifier(identifier: string): User | null {
        const stmt = this.db.prepare("SELECT * FROM user_auth WHERE identifier = ?");
        const row = stmt.get(identifier) as UserAuthRow | undefined;
        if (row) {
            const userId = row.user_id;
            const userStmt = this.db.prepare("SELECT * FROM users WHERE user_id = ?");
            const userRow = userStmt.get(userId) as UserRow | undefined;
            if (userRow) {
                return new User(userRow.user_id, identifier, userRow.name);
            }
        }
        return null;
    }

    saveAppToken(userId: number, appToken: string): void {
        this.db
            .prepare("UPDATE user_auth SET credentials = ? WHERE user_id = ?")
            .run(appToken, userId)
    }
}