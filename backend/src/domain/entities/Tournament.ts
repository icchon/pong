import { GameBase } from "./GameBase";
import { User } from "./User";
import { Match } from "./Match";
import { GameSetting } from "../game/GameSetting";

export interface TournamentRound {
    roundNumber: number;
    matches: Match[];
}

export class Tournament extends GameBase {
    constructor(
        game_setting: GameSetting,
        public participants: User[] = [],
        public bracket: TournamentRound[] = [],
    ) {
        super(participants, game_setting);
    }

    private createBracket(): void {
        // TODO: トーナメントのブランケットを作成するロジックを実装
    }

    public start(): void {
        if (this.participants.length < 2) {
            throw new Error("Not enough participants to start the tournament");
        }
        this.createBracket();
    }
    
    public finish(winner: User): void {
        if (this.status !== "in_progress") {
            throw new Error("Tournament can only be finished when status is 'in_progress'");
        }
        if (!this.participants.includes(winner)) {
            throw new Error("Winner must be one of the participants in the tournament");
        }
        this.winner = winner;
        this.status = "finished";
        this.finished_at = new Date();
    }
}
