// import { MatchStateDTO } from '@shared/types/match-state.dto';

// export class ServerGame implements MatchStateDTO {
export class MatchStateDTO {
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