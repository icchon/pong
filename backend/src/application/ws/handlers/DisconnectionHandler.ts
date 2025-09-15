import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";

interface AuthenticatedWebSocket {
	userId?: number;
	roomId?: number;
}

export class DisconnectionHandler {
	constructor(
		private gameManager: GameManager,
		private roomService: RoomService
	) {}

	public async handleDisconnection(socket: AuthenticatedWebSocket): Promise<void> {
		const { userId, roomId: roomMatchingId } = socket;

		if (!userId || !roomMatchingId) {
			return;
		}

		// WebSocket切断は何もしない（完全にstateless）
		// room.leave メッセージで既に判断済み
		console.log(
			`[DisconnectionHandler] WebSocket disconnected for user ${userId} - no action needed`
		);
	}
}
