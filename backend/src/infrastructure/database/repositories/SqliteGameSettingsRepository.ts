import { Database } from "better-sqlite3";
import { GameSetting } from "../../../domain/game/GameSetting";
import { IGameSettingsRepository } from "../../../domain/repositories/IGameSettingsRepository";
import logger from "../../logging/logging";

export class SqliteGameSettingsRepository implements IGameSettingsRepository {
	constructor(private db: Database) {}

	async findByRoomId(roomId: number): Promise<GameSetting | null> {
		const stmt = this.db.prepare("SELECT * FROM game_settings WHERE room_id = ?");
		const row = stmt.get(roomId) as { room_id: number; ball_speed: number };
		return row ? new GameSetting(row.room_id, row.ball_speed) : null;
	}

	async update(roomId: number, settings: Partial<GameSetting>): Promise<boolean> {
		if (settings.ball_speed === undefined) return false;
		const stmt = this.db.prepare(
			"UPDATE game_settings SET ball_speed = ?, updated_at = CURRENT_TIMESTAMP WHERE room_id = ?"
		);
		const info = stmt.run(settings.ball_speed, roomId);
		return info.changes > 0;
	}

	async create(roomId: number, settings: Partial<GameSetting>): Promise<boolean> {
		if (settings.ball_speed === undefined) return false;
		const stmt = this.db.prepare(
			"INSERT INTO game_settings (room_id, ball_speed, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)"
		);
		try {
			const info = stmt.run(roomId, settings.ball_speed);
			return info.changes > 0;
		} catch (error) {
			logger.error(`[SqliteGameSettingsRepository] Error creating game settings:`, error);
			return false;
		}
	}
}
