import { User } from "./User";
import { GameBase } from "./GameBase";
import { GameSetting } from "../game/GameSetting";

export class Match extends GameBase {
    constructor(
        public player1: User,
        public player2: User,
        game_setting: GameSetting,
        public player1_score: number = 0,
        public player2_score: number = 0,
    ) {
        super(game_setting);
    }

    public start(): void {
        if (this.status !== "waiting") {
            throw new Error("Match can only be started when status is 'waiting'");
        }
    }

    public finish(winner: User): void {
        if (this.status !== "in_progress") {
            throw new Error("Match can only be finished when status is 'in_progress'");
        }
        if (winner !== this.player1 && winner !== this.player2) {
            throw new Error("Winner must be one of the players in the match");
        }
        this.winner = winner;
        this.status = "finished";
        this.finished_at = new Date();
    }
}
