import { WebSocket } from "ws";
import { ClientMessage } from "@pong/shared/types/events";
import { PlayerInput } from "../../services/game/GameService";
import logger from "../../../infrastructure/logging/logging";

interface AuthenticatedWebSocket extends WebSocket {
	userId?: number;
	roomId?: number;
	gameContext?: "duel" | "tournament";
}

export abstract class AbstractGameHandler {
	public async handleGameMessages(
		socket: AuthenticatedWebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { userId, roomId } = socket;

		if (!userId || roomId === undefined) {
			logger.error("[AbstractGameHandler] Connection details not found for socket.");
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: { code: "AUTH_ERROR", message: "Authentication required" },
				})
			);
			return;
		}

		switch (message.type) {
			case "game.event": {
				await this.handleGameEvent(userId, roomId, message.data, sendMessage, socket);
				break;
			}
			case "game.ready": {
				await this.handleGameReady(userId, roomId, sendMessage, socket);
				break;
			}
			case "game.surrender": {
				await this.handleGameSurrender(userId, roomId, sendMessage, socket);
				break;
			}
			default:
				logger.warn(`[AbstractGameHandler] Unknown game message type: ${message.type}`);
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

	private async handleGameEvent(
		userId: number,
		roomId: number,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void,
		socket: WebSocket
	): Promise<void> {
		try {
			const playerInput: PlayerInput = {
				playerId: userId,
				keycode: data.keycode,
				type: data.key_event as "keydown" | "keyup",
			};
			await this.handlePlayerInput(roomId, playerInput);
		} catch (error) {
			logger.error(`[${this.getHandlerName()}] *** ERROR HANDLING PLAYER INPUT ***:`, error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "GAME_EVENT_ERROR",
						message:
							error instanceof Error
								? error.message
								: "Failed to handle player input",
					},
				})
			);
		}
	}

	private async handleGameReady(
		userId: number,
		roomId: number,
		sendMessage: (socket: WebSocket, message: string) => void,
		socket: WebSocket
	): Promise<void> {
		try {
			await this.setPlayerReady(roomId, userId);
		} catch (error) {
			logger.error(`[${this.getHandlerName()}] Error setting player ready:`, error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "GAME_READY_ERROR",
						message:
							error instanceof Error ? error.message : "Failed to set player ready",
					},
				})
			);
		}
	}

	private async handleGameSurrender(
		userId: number,
		roomId: number,
		sendMessage: (socket: WebSocket, message: string) => void,
		socket: WebSocket
	): Promise<void> {
		try {
			await this.handlePlayerSurrender(roomId, userId);
		} catch (error) {
			logger.error(`[${this.getHandlerName()}] Error handling surrender:`, error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "GAME_SURRENDER_ERROR",
						message:
							error instanceof Error ? error.message : "Failed to handle surrender",
					},
				})
			);
		}
	}

	// 抽象メソッド - 各実装で具体的な処理を定義
	protected abstract setPlayerReady(roomId: number, userId: number): Promise<void>;
	protected abstract handlePlayerInput(roomId: number, input: PlayerInput): Promise<void>;
	protected abstract handlePlayerSurrender(roomId: number, userId: number): Promise<void>;
	protected abstract getHandlerName(): string;
}
