import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";
import { TournamentGameManager } from "../../services/game/TournamentGameManager";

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

		console.log(
			`[DisconnectionHandler] WebSocket disconnected for user ${userId}, gameContext: ${gameContext}`
		);

		// トーナメントの場合、強制終了を試行
		if (gameContext === "tournament" && this.tournamentGameManager) {
			try {
				// roomMatchingIdから実際のroomを取得
				const room = await this.roomService.findRoomByMatchingId(
					roomMatchingId,
					"tournament"
				);
				if (room) {
					console.log(
						`[DisconnectionHandler] Found tournament room ${room.room_id} for disconnected user ${userId}`
					);

					// トーナメントの強制終了を試行
					const terminated =
						await this.tournamentGameManager.terminateTournamentDueToDisconnection(
							room.room_id,
							userId
						);

					if (terminated) {
						console.log(
							`[DisconnectionHandler] Tournament in room ${room.room_id} terminated due to user ${userId} disconnection`
						);
					} else {
						console.log(
							`[DisconnectionHandler] Tournament in room ${room.room_id} not terminated (not in progress or other reason)`
						);
					}
				} else {
					console.log(
						`[DisconnectionHandler] No tournament room found for roomMatchingId ${roomMatchingId}`
					);
				}
			} catch (error) {
				console.error(
					`[DisconnectionHandler] Error handling tournament disconnection for user ${userId}:`,
					error
				);
			}
		}

		// その他の切断処理は現在不要（stateless approach）
		console.log(
			`[DisconnectionHandler] WebSocket disconnection handling completed for user ${userId}`
		);
	}
}
