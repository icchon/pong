import { WebSocket } from "ws";
import { ClientMessage } from "@pong/shared/types/events";
import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";
import { PlayerInput } from "../../services/game/GameService";
import { DuelGameHandler } from "./DuelGameHandler";
import logger from "../../../infrastructure/logging/logging";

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

export class DuelHandler implements MessageHandler {
	private duelGameHandler: DuelGameHandler;

	constructor(
		private gameManager: GameManager,
		private roomService: RoomService
	) {
		this.duelGameHandler = new DuelGameHandler(gameManager, roomService);
	}

	public async handle(
		socket: AuthenticatedWebSocket,
		message: ClientMessage,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { userId, roomId } = socket;

		if (!userId || roomId === undefined) {
			logger.error("[DuelHandler] Connection details not found for socket.");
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
			case "duel.ready": {
				try {
					const result = await this.roomService.setPlayerReadyByMatchingId(
						roomId,
						userId
					);
					if (result.isErr()) {
						logger.error("[DuelHandler] Error setting player ready:", result.error);
						sendMessage(
							socket,
							JSON.stringify({
								type: "error",
								data: { code: "DUEL_READY_ERROR", message: result.error.message },
							})
						);
					}
				} catch (error) {
					logger.error("[DuelHandler] Error setting duel player ready:", error);
					sendMessage(
						socket,
						JSON.stringify({
							type: "error",
							data: {
								code: "DUEL_READY_ERROR",
								message:
									error instanceof Error
										? error.message
										: "Failed to set player ready",
							},
						})
					);
				}
				break;
			}

			case "game.event":
			case "game.ready":
			case "game.surrender": {
				// game.*メッセージは抽象GameHandlerで処理
				await this.duelGameHandler.handleGameMessages(socket, message, sendMessage);
				break;
			}

			default:
				logger.warn(`[DuelHandler] Unknown duel message type: ${message.type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "UNKNOWN_DUEL_MESSAGE",
							message: `Unknown duel message type: ${message.type}`,
						},
					})
				);
		}
	}
}
