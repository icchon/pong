import { WebSocket } from "ws";
import { GameManager } from "../services/game/GameManager";
import { PlayerInput } from "../services/game/GameService";
import { ClientMessage } from "@pong/shared/types/events";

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
		private gameManager: GameManager
	) {}

	public async handle(
		socket: AuthenticatedWebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		if (message.type !== "game.event") {
			return;
		}
		const { data } = message;
        const { userId, roomId } = socket;

		if (!userId || roomId === undefined) {
			console.error("[GameHandler] Connection details not found for socket.");
			// TODO: send error message to client
			return;
		}

		console.log(`[GameHandler] Player ${userId} in room ${roomId} sent input: ${data.key_event} ${data.keycode}`);

		const playerInput: PlayerInput = {
			playerId: userId,
			keycode: data.keycode,
			type: data.key_event as "keydown" | "keyup",
		};

		this.gameManager.handlePlayerInput(roomId, playerInput);
	}
}