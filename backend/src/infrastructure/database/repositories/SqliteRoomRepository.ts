import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { Room } from "../../../domain/entities/Room";
import { Database } from "better-sqlite3";
import { Status } from "../../../domain/entities/Room"; // ステータスだけで独立させる

type UserId = {
    user_id: number 
};

type RoomRow = {
    room_id: number;
    game_type: string;
    status: Status;
    owner_id: number | null;
    max_participants: number;
    is_random: boolean;
    room_matching_id: number;
    created_at: Date;
    finished_at: Date | null;
};


export class SqliteRoomRepository implements IRoomRepository {
	private db: Database;

	constructor(db: Database) {
		this.db = db;
	}

	public async create(gameType: string, maxParticipants: number, isRandom: boolean): Promise<Room> {
		const createRoomTransaction = this.db.transaction(() => {
            // db上に新規roomの作成
			const roomInsertStmt = this.db.prepare(`
                INSERT INTO rooms(
                    game_type,
                    status,
                    owner_id,
                    max_participants,
                    is_random,
                    room_matching_id)
                VALUES (?, ?, ?, ?, ?, ?)`);

            const roomMatchingId = Math.floor(100000 + Math.random() * 900000);
			const info: any = roomInsertStmt.run(
				gameType,
				"waiting",
                null,
                maxParticipants,
				isRandom ? 1 : 0,
				roomMatchingId
			);

            // ゲーム設定dbの初期化
			const roomId: number = info.lastInsertRowid;
			const gameSettingStmt = this.db.prepare(`
                INSERT INTO game_settings (
                    room_id,
                    ball_speed)
                VALUES (?, ?)`);
			gameSettingStmt.run(roomId, 5);

            // 作成されたroomの情報を取得し、Roomエンティティを生成
            const newRoomStmt = this.db.prepare(`
                SELECT *
                FROM rooms
                WHERE room_id = ?`);
            const newRoomRow: RoomRow = newRoomStmt.get(roomId) as RoomRow;

            const newRoom = new Room(
                newRoomRow.room_id,
                newRoomRow.game_type,
                newRoomRow.status,
                newRoomRow.owner_id,
                newRoomRow.max_participants,
                newRoomRow.is_random,
                newRoomRow.room_matching_id,
                newRoomRow.created_at,
                newRoomRow.finished_at,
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
            // ルームステータスの更新
            const updateRoomStmt = this.db.prepare(`
                UPDATE rooms
                SET
                    status = ?,
                    owner_id = ?,
                    finished_at = ?
                WHERE room_id = ?`);
            updateRoomStmt.run(room.status, room.owner_id, room.finished_at, room.room_id);

            // ルーム参加者の追加・削除更新
            const participantsStmt = this.db.prepare(`
                SELECT user_id
                FROM room_participants
                WHERE room_id = ?`);
            const existingParticipantIds: UserId[] = participantsStmt.all(room.room_id) as UserId[];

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
        const findByRoomIdTransaction = this.db.transaction((roomId: number) => {
            // ルームIDでルームを検索
            const findRoomStmt = this.db.prepare(`
                SELECT *
                FROM rooms
                WHERE room_id = ?`);
            const existRoomRow = findRoomStmt.get(roomId) as RoomRow | undefined;
            if (!existRoomRow) {
                return null;
            }
    
            // ルーム参加者のIDを取得
            const findParticipantsStmt = this.db.prepare(`
                SELECT user_id
                FROM room_participants
                WHERE room_id = ?`).pluck();
            const participantsIds = findParticipantsStmt.all(existRoomRow.room_id) as number[];
    
            // dbから取得した情報をもとにRoomエンティティを生成
            const newRoom: Room = new Room(
                    existRoomRow.room_id,
                    existRoomRow.game_type,
                    existRoomRow.status,
                    existRoomRow.owner_id,
                    existRoomRow.max_participants,
                    existRoomRow.is_random,
                    existRoomRow.room_matching_id,
                    existRoomRow.created_at,
                    existRoomRow.finished_at,
                    participantsIds
            );
    
            return newRoom;
        });

        try {
            return findByRoomIdTransaction(roomId);
        } catch (error) {
            console.error("Error finding room by RoomID:", error);
            throw new Error("Failed to find room");
        }
    }

	public async findByMatchingId(matchingId: number, gameType: string): Promise<Room | null> {
        const findByMatchingIdTransaction = this.db.transaction((matchingId: number, gameType: string) => {
            // マッチングIDとゲームタイプでルームを検索
            const findRoomStmt = this.db.prepare(`
                SELECT *
                FROM rooms
                WHERE room_matching_id = ? AND game_type = ?`);
            const existRoomRow = findRoomStmt.get(matchingId, gameType) as RoomRow | undefined;
            if (!existRoomRow) {
                return null;
            }
    
            // ルーム参加者のIDを取得
            const findParticipantsStmt = this.db.prepare(`
                SELECT user_id
                FROM room_participants
                WHERE room_id = ?`).pluck();
    
            const participantsIds: number[] = findParticipantsStmt.all(existRoomRow.room_id) as number[];
    
            // dbから取得した情報をもとにRoomエンティティを生成
            const newRoom: Room = new Room(
                    existRoomRow.room_id,
                    existRoomRow.game_type,
                    existRoomRow.status,
                    existRoomRow.owner_id,
                    existRoomRow.max_participants,
                    existRoomRow.is_random,
                    existRoomRow.room_matching_id,
                    existRoomRow.created_at,
                    existRoomRow.finished_at,
                    participantsIds
            );
            return newRoom;
        });

        try {
            return findByMatchingIdTransaction(matchingId, gameType);
        } catch (error) {
            console.error("Error finding room by MatchingID:", error);
            throw new Error("Failed to find room");
        }
	}

	public async findDuelRandomRoom(): Promise<Room | null> {
        const findDuelRandomRoomTransaction = this.db.transaction(() => {
            const findRoomStmt = this.db.prepare(`
                SELECT *
                FROM rooms
                WHERE is_random = 1 AND game_type = 'duel' AND status = 'waiting'`);
            const existRoomRow = findRoomStmt.get() as RoomRow | undefined;
            if (!existRoomRow) {
                return null;
            }
    
            const findParticipantsStmt = this.db.prepare(`
                SELECT user_id
                FROM room_participants
                WHERE room_id = ?`).pluck();
    
            const participantsIds: number[] = findParticipantsStmt.all(existRoomRow.room_id) as number[];
    
            if (participantsIds.length >= existRoomRow.max_participants) {
                return null; // 参加者が最大数に達している場合はnullを返す
            }
    
            const newRoom: Room = new Room(
                existRoomRow.room_id,
                existRoomRow.game_type,
                existRoomRow.status,
                existRoomRow.owner_id,
                existRoomRow.max_participants,
                existRoomRow.is_random,
                existRoomRow.room_matching_id,
                existRoomRow.created_at,
                existRoomRow.finished_at,
                participantsIds
            );
    
            return newRoom;
        });

        try {
            return findDuelRandomRoomTransaction();
        } catch (error) {
            console.error("Error finding duel random room:", error);
            throw new Error("Failed to find duel random room");
        }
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
