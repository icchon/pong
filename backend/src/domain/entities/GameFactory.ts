import { GameBase } from "./GameBase";
import { Match } from "./Match";
// import { Tournament } from "./Tournament"; // 将来の拡張のためにコメントアウト
import { User } from "./User";
import { GameSetting } from "../game/GameSetting";

export class GameFactory {
    public static create(
        game_type: "duel" | "tournament",
        participants: User[],
        game_setting: GameSetting,
    ): GameBase {
        switch (game_type) {
            case "duel":
                // Matchのインスタンス化はここで行う
                return new Match(participants, game_setting);

            case "tournament":
                // 将来Tournamentクラスが実装されたら、ここでインスタンス化する
                // return new Tournament(participants, game_setting);
                throw new Error("Tournament creation logic not implemented yet");

            default:
                // 網羅性チェックにより、将来新しいgame_typeが追加された際にコンパイルエラーを発生させる
                const exhaustiveCheck: never = game_type;
                throw new Error(`Unknown game type: ${exhaustiveCheck}`);
        }
    }
}
