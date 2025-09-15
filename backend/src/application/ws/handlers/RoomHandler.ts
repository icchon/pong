import { WebSocket } from "ws";
import { ClientMessage } from "@pong/shared/types/events";
import { RoomService } from "../../services/game/RoomService";
import { DisconnectionHandler } from "./DisconnectionHandler";
import type { RoomSettingsUpdateData } from "@pong/shared/types/room";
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

export class RoomHandler implements MessageHandler {
	private disconnectionHandler?: DisconnectionHandler;

	constructor(private roomService: RoomService) {}

	public setDisconnectionHandler(handler: DisconnectionHandler): void {
		this.disconnectionHandler = handler;
	}

	public async handle(
		socket: AuthenticatedWebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { userId, roomId } = socket;

		if (!userId || roomId === undefined) {
			logger.error("[RoomHandler] Connection details not found for socket.");
			return;
		}

		switch (message.type) {
			case "room.leave": {
				console.log(
					`[RoomHandler] Player ${userId} leaving room ${roomId} (reason: ${message.data.reason})`
				);

				// まず duel タイプで検索、見つからない場合は tournament で検索
				let room = await this.roomService.findRoomByMatchingId(roomId, "duel");
				if (!room) {
					room = await this.roomService.findRoomByMatchingId(roomId, "tournament");
				}

				if (!room) {
					console.warn(
						`[RoomHandler] Room not found for matchingId ${roomId}, user may have already been removed`
					);
					return;
				}

				console.log(
					`[RoomHandler] Found actual room_id ${room.room_id} (type: ${room.game_type}) for leave from matchingId ${roomId}`
				);

				// DisconnectionHandlerに明示的な退出を通知（理由も含める）
				if (this.disconnectionHandler) {
					this.disconnectionHandler.markExplicitLeave(
						userId,
						room.room_id,
						message.data.reason
					);
				}

				// 即座にルームからプレイヤーを削除（遅延処理なし）
				await this.roomService.removePlayerFromRoom(room.room_id, userId);
				console.log(
					`[RoomHandler] Player ${userId} immediately removed from room ${room.room_id} (type: ${room.game_type})`
				);
				break;
			}
			case "room.status_request": {
				console.log(
					`[RoomHandler] Room status requested by user ${userId} for room ${roomId}`
				);

				// まず duel タイプで検索、見つからない場合は tournament で検索
				let room = await this.roomService.findRoomByMatchingId(roomId, "duel");
				if (!room) {
					room = await this.roomService.findRoomByMatchingId(roomId, "tournament");
				}

				if (room) {
					console.log(`[RoomHandler] Sending room.status for room ${room.room_id}`);
					// 要求したクライアントに直接room.statusを送信
					const roomStatusMessage = {
						type: "room.status",
						data: {
							players: room.participants.map((p: any) => ({
								id: p.user_id.toString(),
								name: p.name,
								ready: p.is_ready || false,
							})),
							ownerId: room.owner_id?.toString(),
						},
					};
					sendMessage(socket, JSON.stringify(roomStatusMessage));
					console.log(`[RoomHandler] Room status sent:`, roomStatusMessage.data);
				} else {
					console.warn(`[RoomHandler] Room not found for status request: ${roomId}`);
					sendMessage(
						socket,
						JSON.stringify({
							type: "error",
							data: {
								code: "ROOM_NOT_FOUND",
								message: `Room not found for ID: ${roomId}`,
							},
						})
					);
				}
				break;
			}
			case "room.settings.update": {
				console.log(
					`[RoomHandler] Settings update request from user ${userId} for room ${roomId}`
				);

				const settingsData = message.data as RoomSettingsUpdateData;
				const result = await this.roomService.updateGameSettings(roomId, userId, {
					ballSpeed: settingsData.ballSpeed,
				});

				if (result.isErr()) {
					const error = result.error;
					logger.warn(`[RoomHandler] Settings update failed:`, error.message);
					sendMessage(
						socket,
						JSON.stringify({
							type: "error",
							data: {
								code: "SETTINGS_UPDATE_FAILED",
								message: error.message,
							},
						})
					);
				} else {
					console.log(`[RoomHandler] Settings updated successfully for room ${roomId}`);
				}
				break;
			}
			default:
				logger.warn(`[RoomHandler] Unknown room message type: ${message.type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "UNKNOWN_ROOM_MESSAGE",
							message: `Unknown room message type: ${message.type}`,
						},
					})
				);
		}
	}
}
