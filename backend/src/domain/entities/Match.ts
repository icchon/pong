import { User } from "./User";
import { GameBase } from "./GameBase";

export class Match extends GameBase {
    constructor(
        public player1: User | null,
        public player2: User | null,
        public player1_score: number = 0,
        public player2_score: number = 0,
    ) {
        super(0);
    }
}