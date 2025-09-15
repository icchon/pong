import { WebSocket } from "ws";
import { GameManager } from "../../services/game/GameManager";
import { PlayerInput } from "../../services/game/GameService";
import { ClientMessage } from "@pong/shared/types/events";
import { RoomService } from "../../services/game/RoomService";
import logger from "../../../infrastructure/logging/logging";

// wsPlugin.tsで定義した型をここでも使えるようにする
interface AuthenticatedWebSocket extends WebSocket {
	userId?: number;
	roomId?: number;
}

interface MessageHandler {
	handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void>;
}

export class GameHandler implements MessageHandler {
	constructor(
		private gameManager: GameManager,
		private roomService: RoomService
	) {}

	public async handle(
		socket: AuthenticatedWebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { userId, roomId } = socket;

		if (!userId || roomId === undefined) {
			logger.error("[GameHandler] Connection details not found for socket.");
			// TODO: クライアントにエラーメッセージを送信
			return;
		}

		switch (message.type) {
			case "game.event": {
				const { data } = message;
				console.log(
					`[GameHandler] Player ${userId} in roomMatchingId ${roomId} sent input: ${data.key_event} ${data.keycode}`
				);

				// roomMatchingIdから実際のroom_idを取得
				const room = await this.roomService.findRoomByMatchingId(roomId, "duel");
				if (!room) {
					console.error(`[GameHandler] Room not found for matchingId ${roomId}`);
					return;
				}

				console.log(
					`[GameHandler] Found actual room_id ${room.room_id} for matchingId ${roomId}`
				);
				const playerInput: PlayerInput = {
					playerId: userId,
					keycode: data.keycode,
					type: data.key_event as "keydown" | "keyup",
				};
				this.gameManager.handlePlayerInput(room.room_id, playerInput);
				break;
			}
			case "game.ready": {
				console.log(
					`[GameHandler] Player ${userId} with roomMatchingId ${roomId} is ready.`
				);
				// game.readyメッセージのdataは空のオブジェクト（transcendence.md設計通り）
				// userIdとroomMatchingIdはWebSocket接続情報から取得
				const result = await this.roomService.setPlayerReadyByMatchingId(roomId, userId);
				if (result.isErr()) {
					logger.error("[GameHandler] Error setting player ready:", result.error);
					sendMessage(
						socket,
						JSON.stringify({
							type: "error",
							data: { code: "READY_ERROR", message: result.error.message },
						})
					);
				}
				break;
			}
			case "game.surrender": {
				console.log(
					`[GameHandler] Player ${userId} in roomMatchingId ${roomId} is surrendering.`
				);

				// roomMatchingIdから実際のroom_idを取得
				const room = await this.roomService.findRoomByMatchingId(roomId, "duel");
				if (!room) {
					console.error(`[GameHandler] Room not found for matchingId ${roomId}`);
					return;
				}

				console.log(
					`[GameHandler] Found actual room_id ${room.room_id} for surrender from matchingId ${roomId}`
				);
				// ゲームマネージャーに降参を通知
				await this.gameManager.handleSurrender(room.room_id, userId);
				break;
			}
			default:
				logger.warn(`[GameHandler] Unknown game message type: ${message.type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "UNKNOWN_GAME_MESSAGE",
							message: `Unknown game message type: ${message.type}`,
						},
					})
				);
		}
	}
}
