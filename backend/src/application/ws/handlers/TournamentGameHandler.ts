import { AbstractGameHandler } from "./AbstractGameHandler";
import { TournamentGameManager } from "../../services/game/TournamentGameManager";
import { PlayerInput } from "../../services/game/GameService";
import logger from "../../../infrastructure/logging/logging";

export class TournamentGameHandler extends AbstractGameHandler {
	constructor(private tournamentGameManager: TournamentGameManager) {
		super();
	}

	protected async setPlayerReady(roomId: number, userId: number): Promise<void> {
		try {
			await this.tournamentGameManager.setPlayerReady(roomId, userId);
		} catch (error) {
			logger.error(
				`[TournamentGameHandler] Error in setPlayerReady for user ${userId}:`,
				error
			);
			throw error; // Re-throw to let AbstractGameHandler handle it
		}
	}

	protected async handlePlayerInput(roomMatchingId: number, input: PlayerInput): Promise<void> {
		// WebSocketのroomIdは実際にはroomMatchingId
		await this.tournamentGameManager.handlePlayerInputByRoomMatchingId(roomMatchingId, input);
	}

	protected async handlePlayerSurrender(roomMatchingId: number, userId: number): Promise<void> {
		// WebSocketのroomIdは実際にはroomMatchingId
		await this.tournamentGameManager.handlePlayerSurrenderByRoomMatchingId(
			roomMatchingId,
			userId
		);
	}

	protected getHandlerName(): string {
		return "TournamentGameHandler";
	}
}
