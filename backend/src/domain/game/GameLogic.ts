import { MatchStateDTO } from "@pong/shared/types/index";

export class ServerGame implements MatchStateDTO {
    constructor(
        public ball: { x: number; y: number },
        public player1: {
            user_id: number;
            display_name: string;
            x: number;
            y: number;
            score: number;
        },
        public player2: {
            user_id: number;
            display_name: string;
            x: number;
            y: number;
            score: number;
        }
    ) {}
}