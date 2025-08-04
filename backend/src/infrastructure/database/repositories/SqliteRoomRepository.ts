import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { Room } from "../../../domain/entities/Room";
import { Database } from "better-sqlite3";

export class SqliteRoomRepository implements IRoomRepository {
    private db: Database;

    constructor(db: Database) {
        this.db = db;
    }

            // const stmt = this.db.prepare("INSERT INTO users (name) VALUES (@name)");
            // const info = stmt.run({ name: user.name });
            // const userID = info.lastInsertRowid;
            // const authStmt = this.db.prepare("INSERT INTO user_auth (user_id, identifier, auth_type) VALUES (?, ?, ?)");
            // authStmt.run(userID, user.identifier, "default");
            // return new User(Number(info.lastInsertRowid), user.identifier, user.name);

    create(room: Room): Room {
        const stmt = this.db.prepare("")
        return room;
    }

    update(room: Room): Room {
        return room;
    }

    findByMatchingId(MatchingId: number): Room | null {
        return null;
    }

    findDuelRandomRoom(): Promise<Room | null> {
        return Promise.resolve(null);
    }

    delete(roomId: number): void {
    }

};
