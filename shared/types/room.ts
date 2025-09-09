
// ゲーム設定の型定義
export interface GameSettingsData {
    ballSpeed: number;
}

// "room.status" 
export interface RoomStatusData {
    players: {
        id: string;
        name: string;
        ready: boolean;
    }[];
    ownerId: string;
    isRandom: boolean;
    gameSettings: GameSettingsData;
}

// "room.end" 
export interface RoomEndData {
    event: string;
}

// "room.settings.update" - ゲーム設定更新用
export interface RoomSettingsUpdateData {
    ballSpeed: number;
}

