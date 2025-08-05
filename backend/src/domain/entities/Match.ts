import { User } from "./User";
import { GameBase } from "./GameBase";
import { GameSetting } from "../game/GameSetting";

export class Match extends GameBase {
    public player1_score: number = 0;
    public player2_score: number = 0;
    public winner_id: number | null = null;
    public match_id: number | null = null;
    public is_finished: boolean = false;

    constructor(
        participants: User[],
        game_setting: GameSetting,
    ) {
        super(participants, game_setting);

        if (participants.length !== 2) {
            throw new Error("Match requires exactly two participants");
        }
    }

    get player1(): User {
        return this.participants[0];
    }

    get player2(): User {
        return this.participants[1];
    }

    public start(): void {
        if (this.status !== "waiting") {
            throw new Error("Match can only be started when status is 'waiting'");
        }
        this.status = "in_progress";
        this.updated_at = new Date();
    }

    public finish(winner: User): void {
        if (this.status !== "in_progress") {
            throw new Error("Match can only be finished when status is 'in_progress'");
        }
        if (!this.participants.includes(winner)) {
            throw new Error("Winner must be one of the players in the match");
        }
        this.winner_id = winner.user_id;
        this.status = "finished";
        this.updated_at = new Date();
        this.finished_at = new Date();
    }

    public updateScore(player1_score: number, player2_score: number): void {
        if (this.status !== "in_progress") {
            throw new Error("Cannot update score when match is not in progress");
        }
        this.player1_score = player1_score;
        this.player2_score = player2_score;
        this.updated_at = new Date();
    }
}
