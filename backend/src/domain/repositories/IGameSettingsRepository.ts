import { GameSetting } from "../game/GameSetting";

export interface IGameSettingsRepository {
	findByRoomId(roomId: number): Promise<GameSetting | null>;
	update(roomId: number, settings: Partial<GameSetting>): Promise<boolean>;
	create(roomId: number, settings: Partial<GameSetting>): Promise<boolean>;
}
