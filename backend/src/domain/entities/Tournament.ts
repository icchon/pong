import { GameBase } from "./GameBase";
import { User } from "./User";
import { Match } from "./Match";

export interface TournamentRound {
    roundNumber: number;
    matches: Match[];
}

export class Tournament extends GameBase {
    constructor(
        public participants_count: 4 | 8,
        public participants: User[] = [],
        public bracket: TournamentRound[] = [],
    ) {
        super(0);
    }
}
