
import { WebSocket } from "ws";
import { GameManager } from "../services/game/GameManager";
import { PlayerInput } from "../services/game/GameService";
import { ClientMessage } from "@pong/shared/types/events";
import { ConnectionManager } from "../services/game/ConnectionManager";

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
		private connectionManager: ConnectionManager
	) {}

	public async handle(
		socket: WebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		if (message.type !== "game.event") {
			return;
		}
		const { data } = message;
		const conn = this.connectionManager.findByWs(socket);
		if (!conn) {
			console.error("[GameHandler] Connection details not found for socket.");
			// TODO: send error message to client
			return;
		}

		console.log(`[GameHandler] Player ${conn.userId} in room ${conn.roomId} sent input: ${data.key_event} ${data.keycode}`);

		const playerInput: PlayerInput = {
			playerId: conn.userId,
			keycode: data.keycode,
			type: data.key_event as "keydown" | "keyup",
		};

		this.gameManager.handlePlayerInput(conn.roomId, playerInput);
	}
}
