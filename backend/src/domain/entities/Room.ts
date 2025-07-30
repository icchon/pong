import { GameBase } from "./GameBase";
import { User } from "./User";

export interface GameSetting {
    ball_speed: number; // ボールの速度
}

export class Room {
    constructor(
        public room_id: number,
        public is_random: boolean = false,
        public owner: User | null,
        public game_setting: GameSetting,
        public room_matching_id: number | null = null,
        public max_participants: 2 | 4 | 8,
        public game_type: "duel" | "tournament",
        public game: GameBase | null,
    ) {}
}
