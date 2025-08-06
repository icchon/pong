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

    // public static create(
    //     game_type: "duel" | "tournament",
    //     participants: User[],
    //     game_setting: GameSetting,
    // ): GameBase {
    //     switch (game_type) {
    //         case "duel":
    //             return new Match(participants, game_setting);
    //         case "tournament":
    //             throw new Error("Tournament creation logic not implemented yet");
    //             // TODO: トーナメントのインスタンス生成ロジックを実装
    //             // 例: return new Tournament(participants, game_setting);
    //         default:
    //             throw new Error(`Unknown game type: ${game_type}`);
    //     }
    // }
}

