import { User } from "./User";
import { GameSetting } from "../game/GameSetting";
import { Match } from "./Match";
import { Status } from "./Room";


export abstract class GameBase {
    constructor(
        public readonly game_setting: GameSetting,
        public readonly created_at: Date = new Date(),
        public updated_at: Date = new Date(),
        // 以下のプロパティはデフォルト値を設定
        public status: Status = "waiting",
        public winner: User | null = null,
        public finished_at: Date | null = null,
        public match_id: number | null = null,
    ) {}
        abstract start(): void;
        abstract finish(winner: User): void;

    public static create(
        game_type: "duel" | "tournament",
        participants: User[],
        game_setting: GameSetting,
    ): GameBase {
        switch (game_type) {
            case "duel":
                if (participants.length !== 2) {
                    throw new Error("Duel requires exactly 2 participants");
                }
                return new Match(participants[0], participants[1],game_setting);
            case "tournament":
                // TODO: トーナメントのインスタンス生成ロジックを実装
                // 例: return new Tournament(participants, game_setting);
                throw new Error("Tournament logic is not yet implemented.");
            default:
                throw new Error(`Unknown game type: ${game_type}`);
        }
    }
}

