import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";
import { TournamentGameManager } from "../../services/game/TournamentGameManager";
import logger from "../../../infrastructure/logging/logging";

interface AuthenticatedWebSocket {
	userId?: number;
	roomId?: number;
	gameContext?: "duel" | "tournament";
}

export class DisconnectionHandler {
	constructor(
		private gameManager: GameManager,
		private roomService: RoomService,
		private tournamentGameManager?: TournamentGameManager
	) {}

	public async handleDisconnection(socket: AuthenticatedWebSocket): Promise<void> {
		const { userId, roomId: roomMatchingId, gameContext } = socket;

		if (!userId || !roomMatchingId) {
			return;
		}

		logger.info(`WebSocket disconnected for user ${userId}, gameContext: ${gameContext}`);

		// トーナメントの場合、強制終了を試行
		if (gameContext === "tournament" && this.tournamentGameManager) {
			try {
				// roomMatchingIdから実際のroomを取得
				const room = await this.roomService.findRoomByMatchingId(
					roomMatchingId,
					"tournament"
				);
				if (room) {
					logger.debug(
						`Found tournament room ${room.room_id} for disconnected user ${userId}`
					);

					// トーナメントの強制終了を試行
					const terminated =
						await this.tournamentGameManager.terminateTournamentDueToDisconnection(
							room.room_id,
							userId
						);

					if (terminated) {
						logger.warn(
							`Tournament in room ${room.room_id} terminated due to user ${userId} disconnection`
						);
					} else {
						logger.debug(
							`Tournament in room ${room.room_id} not terminated (not in progress or other reason)`
						);
					}
				} else {
					logger.debug(`No tournament room found for roomMatchingId ${roomMatchingId}`);
				}
			} catch (error) {
				logger.error(`Error handling tournament disconnection for user ${userId}:`, error);
			}
		}

		// その他の切断処理は現在不要（stateless approach）
		logger.debug(`WebSocket disconnection handling completed for user ${userId}`);
	}
}
