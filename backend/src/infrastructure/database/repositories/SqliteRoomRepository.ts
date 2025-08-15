import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { Room } from "../../../domain/entities/Room";
import { Database } from "better-sqlite3";
import { Status } from "../../../domain/entities/Room"; // ステータスだけで独立させる

export class SqliteRoomRepository implements IRoomRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async create(gameType: string, maxParticipants: number, isRandom: boolean): Promise<Room> {
		const createRoomTransaction = this.db.transaction(() => {
			const roomInsertStmt = this.db.prepare(`
                INSERT INTO rooms(
                    game_type,
                    status,
                    owner_id,
                    max_participants,
                    is_random,
                    room_matching_id)
                VALUES (?, ?, ?, ?, ?, ?)`);
			const info: any = roomInsertStmt.run(
				gameType,
				"waiting",
                null,
                maxParticipants,
				isRandom ? 1 : 0,
				Math.floor(100000 + Math.random() * 900000) // ランダムな6桁の数字を生成
			);

			const roomId: number = info.lastInsertRowid;
            // ゲーム設定dbの初期化
			const gameSettingStmt = this.db.prepare(`
                INSERT INTO game_settings (
                    room_id,
                    ball_speed)
                VALUES (?, ?)`);
			gameSettingStmt.run(roomId, 5);

            const newRoom = new Room(
				roomId,
				maxParticipants,
                "waiting", // 初期状態は"waiting"
				[]
			);
			return newRoom;
		});

		try {
			return createRoomTransaction();
		} catch (error) {
			console.error("Error creating room:", error);
			throw new Error("Failed to create room");
		}
	}

	public async update(room: Room): Promise<boolean> {
		const updateRoomTransaction = this.db.transaction((room: Room) => {
            const updateRoomStmt = this.db.prepare(`
                UPDATE rooms
                SET status = ?
                WHERE room_id = ?`);
            updateRoomStmt.run(room.status, room.room_id);

            const participantsStmt = this.db.prepare(`
                SELECT user_id
                FROM room_participants
                WHERE room_id = ?`);
            const existingParticipantIds: { user_id: number }[] = participantsStmt.all(room.room_id) as { user_id: number }[];

            const existingIds = new Set(existingParticipantIds.map((p) => p.user_id));
            const newIds = new Set(room.participants);

            const insertStmt = this.db.prepare(`
                INSERT INTO room_participants(
                    user_id,
                    room_id)
                VALUES (?, ?)`);
            room.participants.forEach((userId) => {
                if (!existingIds.has(userId)) {
                    insertStmt.run(userId, room.room_id);
                }
            });

            const deleteStmt = this.db.prepare(`
                DELETE FROM room_participants WHERE user_id = ? AND room_id = ?`);
            existingIds.forEach((userId) => {
                if (!newIds.has(userId)) {
                    deleteStmt.run(userId, room.room_id);
                }
            });
        });

		try {
			updateRoomTransaction(room);
		} catch (error) {
			console.error("Error updating room:", error);
			throw new Error("Failed to update room");
		}
		return true;
	}

    public async findByRoomId(roomId: number): Promise<Room | null> {
        const findRoomStmt = this.db.prepare(`
            SELECT room_id, max_participants
            FROM rooms
            WHERE room_id = ?`);
        const row = findRoomStmt.get(roomId) as { room_id: number; max_participants: number; status: Status } | undefined;
        if (!row) {
            return null;
        }

        const findParticipantsStmt = this.db.prepare(`
            SELECT user_id
            FROM room_participants
            WHERE room_id = ?`).pluck();

        const participantsIds = findParticipantsStmt.all(row.room_id) as number[];

        const newRoom: Room = new Room(
            row.room_id,
            row.max_participants, 
            row.status,
            participantsIds
        );

        return newRoom;
    }

	public async findByMatchingId(matchingId: number, gameType: string): Promise<Room | null> {
		const findRoomStmt = this.db.prepare(`
            SELECT room_id, max_participants
            FROM rooms
            WHERE room_matching_id = ? AND game_type = ?`);
		const row = findRoomStmt.get(matchingId, gameType) as { room_id: number; max_participants: number; status: Status } | undefined;
		if (!row) {
			return null;
		}

        const findParticipantsStmt = this.db.prepare(`
            SELECT user_id
            FROM room_participants
            WHERE room_id = ?`).pluck();

        const participantsIds: number[] = findParticipantsStmt.all(row.room_id) as number[];

        const newRoom: Room = new Room(
            row.room_id,
            row.max_participants,
            row.status,
            participantsIds
        );
		return newRoom;
	}

	public async findDuelRandomRoom(): Promise<Room | null> {
		const findRoomStmt = this.db.prepare(`
            SELECT room_id, max_participants
            FROM rooms
            WHERE is_random = 1 AND game_type = 'duel' AND status = 'waiting'`);
		const row = findRoomStmt.get() as { room_id: number; max_participants: number; status: Status } | undefined;
		if (!row) {
			return null;
		}

        const findParticipantsStmt = this.db.prepare(`
            SELECT user_id
            FROM room_participants
            WHERE room_id = ?`).pluck();

        const participantsIds: number[] = findParticipantsStmt.all(row.room_id) as number[];

        console.log(`Found duel random room: ${row.room_id} with participants: ${participantsIds.join(", ")}, max participants: ${row.max_participants}`);

        if (participantsIds.length >= row.max_participants) {
            return null; // 参加者が最大数に達している場合はnullを返す
        }

        const newRoom: Room = new Room(
            row.room_id,
            row.max_participants,
            row.status,
            participantsIds
        );

		return newRoom;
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
}
