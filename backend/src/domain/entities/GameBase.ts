import { User } from "./User";
import { GameSetting } from "../game/GameSetting";
import { Status } from "./Room";


export abstract class GameBase {
    constructor(
        public readonly participants: User[],
        public readonly game_setting: GameSetting,
        // 以下のプロパティはデフォルト値を設定
        public id: number | null = null,
        public status: Status = "waiting",
        public winner: User | null = null,
        public finished_at: Date | null = null,
        public updated_at: Date = new Date(),
        public readonly created_at: Date = new Date(),
    ) {}
        abstract start(): void;
        abstract finish(winner: User): void;
}
