import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { Database } from "better-sqlite3";
import logger from "../../logging/logging";
import { Status } from "../../../domain/entities/Room"; // ステータスだけで独立させる

type UserId = {
	user_id: number;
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

	public async create(
		gameType: string,
		maxParticipants: number,
		isRandom: boolean,
		ownerId?: number
	): Promise<Room> {
		const createRoomTransaction = this.db.transaction(
			(gameType: string, maxParticipants: number, isRandom: boolean, ownerId?: number) => {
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

				// 重複しないroom_matching_idを生成（同期的にチェック）
				let roomMatchingId: number;
				let attempts = 0;
				const maxAttempts = 10;

				const checkExistingStmt = this.db.prepare(`
						SELECT COUNT(*) as count FROM rooms 
						WHERE room_matching_id = ? AND game_type = ?
					`);

				do {
					roomMatchingId = Math.floor(100000 + Math.random() * 900000);
					const result = checkExistingStmt.get(roomMatchingId, gameType) as {
						count: number;
					};
					if (result.count === 0) break;
					attempts++;
				} while (attempts < maxAttempts);

				if (attempts >= maxAttempts) {
					throw new Error("Unable to generate unique room matching ID");
				}

				const info: any = roomInsertStmt.run(
					gameType,
					"waiting",
					ownerId || null,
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
                SELECT
                    *
                FROM
                    rooms
                WHERE
                    room_id = ?`);
				const newRoomRow: RoomRow = newRoomStmt.get(roomId) as RoomRow;

				// ルームエンティティを生成して返す
				return Room.toInstance(newRoomRow, []) as Room;
			}
		);

		try {
			return createRoomTransaction(gameType, maxParticipants, isRandom, ownerId);
		} catch (error) {
			logger.error("Error creating room:", error);
			throw new Error("Failed to create room");
		}
	}

	public async update(room: Room): Promise<boolean> {
		const updateRoomTransaction = this.db.transaction((room: Room) => {
			// ルームステータスの更新
			const updateRoomStmt = this.db.prepare(`
                UPDATE
                    rooms
                SET
                    status = ?,
                    owner_id = ?,
                    finished_at = ?
                WHERE
                    room_id = ?`);
			updateRoomStmt.run(room.status, room.owner_id, room.finished_at, room.room_id);

			// 現在のDB上の参加者IDを取得
			const participantsStmt = this.db.prepare(`
                SELECT
                    user_id
                FROM
                    room_participants
                WHERE
                    room_id = ?`);
			const existingParticipantIds: UserId[] = participantsStmt.all(room.room_id) as UserId[];
			const existingIds = new Set(existingParticipantIds.map((p) => p.user_id));

			// Roomエンティティの現在の参加者IDを取得
			const currentParticipantIds = new Set(room.participants.map((p) => p.user_id));

			// 参加者追加SQL
			const insertStmt = this.db.prepare(`
                INSERT INTO room_participants(
                    user_id,
                    room_id)
                VALUES (?, ?)`);

			// Roomエンティティにはいるが、DBにはいない参加者を追加
			currentParticipantIds.forEach((userId) => {
				if (!existingIds.has(userId)) {
					insertStmt.run(userId, room.room_id);
				}
			});

			// 参加者削除SQL
			const deleteStmt = this.db.prepare(`
                DELETE
                FROM
                    room_participants
                WHERE
                    user_id = ? AND room_id = ?`);

			// DBにはいるが、Roomエンティティにはいない参加者を削除
			existingIds.forEach((userId) => {
				if (!currentParticipantIds.has(userId)) {
					deleteStmt.run(userId, room.room_id);
				}
			});
		});

		try {
			updateRoomTransaction(room);
		} catch (error) {
			logger.error("Error updating room:", error);
			throw new Error("Failed to update room");
		}
		return true;
	}

	public async findByRoomId(roomId: number): Promise<Room | null> {
		const findByRoomIdTransaction = this.db.transaction((roomId: number) => {
			// ルームIDでルームを検索
			const findRoomStmt = this.db.prepare(`
                SELECT
                    *
                FROM
                    rooms
                WHERE
                    room_id = ?`);
			const existRoomRow = findRoomStmt.get(roomId) as RoomRow | undefined;
			if (!existRoomRow) {
				return null;
			}

			// ルーム参加者のIDを取得
			const findParticipantsStmt = this.db
				.prepare(
					`
                SELECT
                    user_id
                FROM
                    room_participants
                WHERE
                    room_id = ?`
				)
				.pluck();
			const participantsIds = findParticipantsStmt.all(existRoomRow.room_id) as number[];

			// 参加者のUserエンティティを取得
			let usersRow: any[] = [];
			if (participantsIds.length !== 0) {
				const placeholders = participantsIds.map(() => "?").join(",");
				const usersStmt = this.db.prepare(`
                    SELECT
                        u.*,
                        ua.identifier,
                        rp.is_ready
                    FROM
                        users AS u
                    INNER JOIN
                        user_auth AS ua ON u.user_id = ua.user_id
                    INNER JOIN
                        room_participants AS rp ON u.user_id = rp.user_id
                    WHERE
                        u.user_id IN (${placeholders}) AND rp.room_id = ?`);

				usersRow = usersStmt.all(...participantsIds, existRoomRow.room_id) as User[];
			}

			// ルームエンティティを生成して返す
			return Room.toInstance(existRoomRow, usersRow) as Room;
		});

		try {
			return findByRoomIdTransaction(roomId);
		} catch (error) {
			logger.error("Error finding room by RoomID:", error);
			throw new Error("Failed to find room");
		}
	}

	public async findByMatchingId(matchingId: number, gameType: string): Promise<Room | null> {
		const findByMatchingIdTransaction = this.db.transaction(
			(matchingId: number, gameType: string) => {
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
				const findParticipantsStmt = this.db
					.prepare(
						`
                SELECT
                    user_id
                FROM
                    room_participants
                WHERE
                    room_id = ?`
					)
					.pluck();
				const participantsIds: number[] = findParticipantsStmt.all(
					existRoomRow.room_id
				) as number[];

				// 参加者のUserエンティティを取得
				let usersRow: any[] = [];
				if (participantsIds.length !== 0) {
					const placeholders = participantsIds.map(() => "?").join(",");
					const usersStmt = this.db.prepare(`
                    SELECT
                        u.*,
                        ua.identifier
                    FROM
                        users AS u
                    INNER JOIN
                        user_auth AS ua ON u.user_id = ua.user_id
                    WHERE
                        u.user_id IN (${placeholders})`);

					usersRow = usersStmt.all(...participantsIds) as User[];
				}

				// ルームエンティティを生成して返す
				return Room.toInstance(existRoomRow, usersRow) as Room;
			}
		);

		try {
			return findByMatchingIdTransaction(matchingId, gameType);
		} catch (error) {
			logger.error("Error finding room by MatchingID:", error);
			throw new Error("Failed to find room");
		}
	}

	public async findDuelRandomRoom(): Promise<Room | null> {
		const findDuelRandomRoomTransaction = this.db.transaction(() => {
			// ランダムデュエルルームを検索
			const findRoomStmt = this.db.prepare(`
                SELECT
                    r.*
                FROM
                    rooms r
                LEFT JOIN
                    room_participants rp ON r.room_id = rp.room_id
                WHERE
                    r.is_random = 1 AND r.game_type = 'duel' AND r.status = 'waiting'
                GROUP BY
                    r.room_id
                HAVING
                    COUNT(rp.user_id) < 2`);
			const existRoomRow = findRoomStmt.get() as RoomRow | undefined;
			if (!existRoomRow) {
				return null;
			}

			// ルーム参加者のIDを取得
			const findParticipantsStmt = this.db
				.prepare(
					`
                SELECT
                    user_id
                FROM
                    room_participants
                WHERE
                    room_id = ?`
				)
				.pluck();
			const participantsIds: number[] = findParticipantsStmt.all(
				existRoomRow.room_id
			) as number[];

			// 参加者が最大数に達している場合はnullを返す
			if (participantsIds.length >= existRoomRow.max_participants) {
				return null;
			}

			// 参加者のUserエンティティを取得
			let usersRow: any[] = [];
			if (participantsIds.length !== 0) {
				const placeholders = participantsIds.map(() => "?").join(",");
				const usersStmt = this.db.prepare(`
                    SELECT
                        u.*,
                        ua.identifier,
                        rp.is_ready
                    FROM
                        users AS u
                    INNER JOIN
                        user_auth AS ua ON u.user_id = ua.user_id
                    INNER JOIN
                        room_participants AS rp ON u.user_id = rp.user_id
                    WHERE
                        u.user_id IN (${placeholders}) AND rp.room_id = ?`);

				usersRow = usersStmt.all(...participantsIds, existRoomRow.room_id) as User[];
			}

			// ルームエンティティを生成して返す
			return Room.toInstance(existRoomRow, usersRow) as Room;
		});

		try {
			return findDuelRandomRoomTransaction();
		} catch (error) {
			logger.error("Error finding duel random room:", error);
			throw new Error("Failed to find duel random room");
		}
	}

	public async delete(roomId: number): Promise<boolean> {
		const deleteRoomStmt = this.db.prepare(`
            DELETE FROM rooms WHERE room_id = ?
        `);
		const info = deleteRoomStmt.run(roomId);
		if (info.changes === 0) {
			logger.error(`No room found with ID: ${roomId}`);
			return false;
		}
		return Promise.resolve(true);
	}

	public async updateParticipantReadyStatus(
		roomId: number,
		userId: number,
		isReady: boolean
	): Promise<boolean> {
		const updateStmt = this.db.prepare(`
            UPDATE room_participants
            SET is_ready = ?
            WHERE room_id = ? AND user_id = ?
        `);
		const info = updateStmt.run(isReady ? 1 : 0, roomId, userId);
		if (info.changes === 0) {
			logger.warn(
				`No participant found with userId: ${userId} in roomId: ${roomId} to update ready status.`
			);
			return false;
		}
		return true;
	}

	public async findActiveRoomByUserId(userId: number): Promise<Room | null> {
		const findActiveRoomTransaction = this.db.transaction((userId: number) => {
			// ユーザーが参加している待機中または進行中のルームを検索
			const findRoomStmt = this.db.prepare(`
                SELECT
                    r.*
                FROM
                    rooms r
                INNER JOIN
                    room_participants rp ON r.room_id = rp.room_id
                WHERE
                    rp.user_id = ? AND (r.status = 'waiting' OR r.status = 'in_progress')
                LIMIT 1`);
			const existRoomRow = findRoomStmt.get(userId) as RoomRow | undefined;
			if (!existRoomRow) {
				return null;
			}

			// ルーム参加者のIDを取得
			const findParticipantsStmt = this.db
				.prepare(
					`
                SELECT
                    user_id
                FROM
                    room_participants
                WHERE
                    room_id = ?`
				)
				.pluck();
			const participantsIds: number[] = findParticipantsStmt.all(
				existRoomRow.room_id
			) as number[];

			// 参加者のUserエンティティを取得
			let usersRow: any[] = [];
			if (participantsIds.length !== 0) {
				const placeholders = participantsIds.map(() => "?").join(",");
				const usersStmt = this.db.prepare(`
                    SELECT
                        u.*,
                        ua.identifier,
                        rp.is_ready
                    FROM
                        users AS u
                    INNER JOIN
                        user_auth AS ua ON u.user_id = ua.user_id
                    INNER JOIN
                        room_participants AS rp ON u.user_id = rp.user_id
                    WHERE
                        u.user_id IN (${placeholders}) AND rp.room_id = ?`);

				usersRow = usersStmt.all(...participantsIds, existRoomRow.room_id) as User[];
			}

			// ルームエンティティを生成して返す
			return Room.toInstance(existRoomRow, usersRow) as Room;
		});

		try {
			return findActiveRoomTransaction(userId);
		} catch (error) {
			logger.error("Error finding active room by userId:", error);
			throw new Error("Failed to find active room by userId");
		}
	}
}
