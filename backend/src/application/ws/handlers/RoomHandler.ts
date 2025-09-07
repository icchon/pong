import { WebSocket } from "ws";
import { wsService } from "../wsService";
import { Room } from "../../../domain/entities/Room";
import type { RoomStatusData } from "@pong/shared/types/room";

interface MessageHandler {
	handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void>;
}

export class RoomHandler implements MessageHandler {
	constructor() {}

	async handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { type } = data;

		switch (type) {
			case "room.join":
				await this.handleRoomJoin(socket, data, sendMessage);
				break;
			default:
				console.warn(`Unknown room message type: ${type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "UNKNOWN_ROOM_MESSAGE",
							message: `Unknown room message type: ${type}`,
						},
					})
				);
		}
	}

	private async handleRoomJoin(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		try {
			console.log("Handling room.join message:", data);

			// Acknowledge the join request
			sendMessage(
				socket,
				JSON.stringify({
					type: "room.join.success",
					data: { message: "Room join message received successfully" },
				})
			);
		} catch (error) {
			console.error("Error handling room join:", error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "ROOM_JOIN_ERROR",
						message: "Failed to handle room join",
					},
				})
			);
		}
	}

	// room.statusを全クライアントにブロードキャストする静的メソッド
	public static broadcastRoomStatus(room: Room): void {
		const roomStatusData: RoomStatusData = {
			players: room.participants.map((participant) => ({
				id: participant.user_id.toString(),
				name: participant.name,
			})),
		};

		const message = {
			type: "room.status",
			data: roomStatusData,
		};

		console.log(`Broadcasting room.status for room ${room.room_id}:`, roomStatusData);
		wsService.broadcast(JSON.stringify(message));
	}
}
