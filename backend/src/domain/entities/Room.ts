import { GameBase } from "./GameBase";
import { User } from "./User";

export interface GameSetting {
    ball_speed: number; // ボールの速度
}

export class Room {
    constructor(
        public readonly room_id: number,
        public readonly is_random: boolean = false,
        public owner: User | null,
        public game_setting: GameSetting,
        public readonly room_matching_id: number | null = null,
        public readonly max_participants: 2 | 4 | 8,
        public readonly game_type: "duel" | "tournament",
        public game: GameBase | null,
    ) {}
}
