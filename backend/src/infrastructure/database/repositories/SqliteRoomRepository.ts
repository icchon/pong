import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { Room } from "../../../domain/entities/Room";
import { Database } from "better-sqlite3";

export class SqliteRoomRepository implements IRoomRepository {
    private db: Database;

    constructor(db: Database) {
        this.db = db;
    }

    public async create(room: Room): Promise<Room> {
        const createRoomTransaction = this.db.transaction((room: Room) => {
            const gameSettingStmt = this.db.prepare(`
                INSERT INTO game_settings (ball_speed)
                VALUES (?)`);
            const settingInfo: any = gameSettingStmt.run(room.game_setting.ball_speed);

            const roomInsertStmt = this.db.prepare(`
                INSERT INTO rooms(
                    game_type,
                    status,
                    owner_id,
                    game_setting_id,
                    is_random,
                    room_matching_id)
                VALUES (?, ?, ?, ?, ?, ?)`);
            const info: any = roomInsertStmt.run(
                room.game_type,
                room.status,
                room.owner?.user_id ?? null,
                settingInfo.lastInsertRowid,
                room.is_random ? 1 : 0,
                room.room_matching_id ?? 0
            );

            const roomId: number = info.lastInsertRowid;
            const newRoom = new Room(
                roomId,
                room.is_random,
                room.game_type,
                room.max_participants,
                room.game_setting,
                room.participants,
                room.game,
                room.room_matching_id,
                room.status,
                room.owner
            );
            return newRoom;
        });

        try {
            const newRoom = createRoomTransaction(room);
            return newRoom;
        } catch (error) {
            console.error("Error creating room:", error);
            throw new Error("Failed to create room");
        }
    }

    public async update(room: Room): Promise<boolean> {
        const updateRoomTransaction = this.db.transaction((room: Room) => {
            let finishedAt: string | null = null;

            if (room.status === "finished") {
                finishedAt = new Date().toISOString();
            }
            const roomUpdateStmt = this.db.prepare(`
                UPDATE rooms SET
                    status = ?,
                    owner_id = ?,
                    game_setting_id = ?,
                    finished_at = ?
                WHERE room_id = ?`);
            roomUpdateStmt.run(
                room.status,
                room.owner?.user_id ?? null,
                room.game_setting.ball_speed,
                finishedAt,
                room.room_id
            );
        });

        try {
            updateRoomTransaction(room);
        } catch (error) {
            console.error("Error updating room:", error);
            throw new Error("Failed to update room");
        }
        return true;
    }

    public async findByMatchingId(matchingId: number, gameType: string): Promise<number | null> {
        const findRoomStmt = this.db.prepare(`
            SELECT room_id FROM rooms WHERE room_matching_id = ? AND game_type = ?
        `);
        const row = findRoomStmt.get(matchingId, gameType) as { room_id: number | null };
        if (!row) {
            return null;
        }
        return row.room_id;
    }

    public async findDuelRandomRoom(): Promise<number | null> {
        const findRoomStmt = this.db.prepare(`
            SELECT room_id FROM rooms WHERE is_random = 1 AND game_type = 'duel'
        `);
        const row = findRoomStmt.get() as { room_id: number | null };
        if (!row) {
            return null;
        }
        return row.room_id;
    }

    public async delete(roomId: number): Promise<boolean> {
        const deleteRoomStmt = this.db.prepare(`
            DELETE FROM rooms WHERE room_id = ?
        `);
        const info = deleteRoomStmt.run(roomId);
        if (info.changes === 0) {
            console.error(`No room found with ID: ${roomId}`);
            return false;
        }
        return Promise.resolve(true);
    }

};
