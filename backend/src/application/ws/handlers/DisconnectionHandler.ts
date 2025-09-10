import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";

interface AuthenticatedWebSocket {
	userId?: number;
	roomId?: number;
}

export class DisconnectionHandler {
	private explicitLeaves = new Set<string>(); // 明示的に退出したユーザーを記録

	constructor(
		private gameManager: GameManager,
		private roomService: RoomService
	) {}

	// 明示的な退出を記録（room.leave メッセージを受信した際に呼ぶ）
	public markExplicitLeave(userId: number, roomId: number, reason?: string): void {
		const key = `${userId}-${roomId}`;
		this.explicitLeaves.add(key);
		console.log(
			`[DisconnectionHandler] Marked explicit leave for user ${userId} room ${roomId} (reason: ${reason || "unknown"})`
		);
	}

	public async handleDisconnection(socket: AuthenticatedWebSocket): Promise<void> {
		const { userId, roomId: roomMatchingId } = socket;

		if (!userId || !roomMatchingId) {
			return;
		}

		try {
			// まず duel タイプで検索、見つからない場合は tournament で検索
			let room = await this.roomService.findRoomByMatchingId(roomMatchingId, "duel");
			if (!room) {
				room = await this.roomService.findRoomByMatchingId(roomMatchingId, "tournament");
			}

			if (!room) {
				return;
			}

			// 明示的な退出かどうかをチェック
			const explicitLeaveKey = `${userId}-${room.room_id}`;
			if (this.explicitLeaves.has(explicitLeaveKey)) {
				console.log(
					`[DisconnectionHandler] Explicit leave detected for user ${userId}, room ${room.room_id} - already processed`
				);
				this.explicitLeaves.delete(explicitLeaveKey);
				// 明示的な退出の場合は既にRoomHandlerで処理済みなので何もしない
				return;
			}

			// 予期しない切断の場合は即座に処理
			if (room.status === "in_progress") {
				// ゲーム中の場合、即座に切断処理
				console.log(
					`[DisconnectionHandler] Immediate disconnect for user ${userId} in game room ${room.room_id}`
				);
				this.gameManager.handleDisconnect(room.room_id, userId);
			} else {
				// 待機中の場合、即座にルームからプレイヤーを削除
				console.log(
					`[DisconnectionHandler] Immediate removal for user ${userId} from waiting room ${room.room_id}`
				);
				await this.roomService.removePlayerFromRoom(room.room_id, userId);
			}
		} catch (error) {
			// Error processing disconnection, continue
		}
	}
}
