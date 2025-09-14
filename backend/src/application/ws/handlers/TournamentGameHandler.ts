import { AbstractGameHandler } from "./AbstractGameHandler";
import { TournamentGameManager } from "../../services/game/TournamentGameManager";
import { PlayerInput } from "../../services/game/GameService";

export class TournamentGameHandler extends AbstractGameHandler {
    constructor(
        private tournamentGameManager: TournamentGameManager
    ) {
        super();
    }

    protected async setPlayerReady(roomId: number, userId: number): Promise<void> {
        console.log(`[TournamentGameHandler] setPlayerReady called - roomId: ${roomId}, userId: ${userId}`);
        console.log(`[TournamentGameHandler] Player ${userId} is ready for game`);
        try {
            console.log(`[TournamentGameHandler] About to call tournamentGameManager.setPlayerReady(${roomId}, ${userId})`);
            await this.tournamentGameManager.setPlayerReady(roomId, userId);
            console.log(`[TournamentGameHandler] Player ${userId} marked as ready`);
        } catch (error) {
            console.error(`[TournamentGameHandler] Error in setPlayerReady for user ${userId}:`, error);
            throw error; // Re-throw to let AbstractGameHandler handle it
        }
    }

    protected async handlePlayerInput(roomMatchingId: number, input: PlayerInput): Promise<void> {
        // WebSocketのroomIdは実際にはroomMatchingId
        await this.tournamentGameManager.handlePlayerInputByRoomMatchingId(roomMatchingId, input);
    }

    protected async handlePlayerSurrender(roomMatchingId: number, userId: number): Promise<void> {
        // WebSocketのroomIdは実際にはroomMatchingId
        await this.tournamentGameManager.handlePlayerSurrenderByRoomMatchingId(roomMatchingId, userId);
    }

    protected getHandlerName(): string {
        return "TournamentGameHandler";
    }
}