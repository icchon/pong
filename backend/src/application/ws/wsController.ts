import { WebSocket, RawData } from "ws";
// import type { ClientMessage } from "@pong/shared/types/events";

interface MessageHandler {
	handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void>;
}

export class WsController {
	private messageHandlers: Map<string, MessageHandler> = new Map();

	public registerHandler(messageType: string, handler: MessageHandler): void {
		this.messageHandlers.set(messageType, handler);
	}

	public onConnection(
		socket: WebSocket,
		sendMessage: (socket: WebSocket, message: string) => void
	): void {
		sendMessage(
			socket,
			JSON.stringify({
				type: "welcome",
				data: { message: "Welcome! You are now connected to WebSocket server." },
			})
		);
	}

	public async onMessage(
		socket: WebSocket,
		message: RawData,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		try {
			const messageString = message.toString();
			console.log(`[wsController] Received raw message: ${messageString}`);

			const parsedMessage: any = JSON.parse(messageString);
			const { type, data } = parsedMessage;

			if (!type) {
				console.error("[wsController] Message type is missing", parsedMessage);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: { code: "INVALID_MESSAGE", message: "Message type is required" },
					})
				);
				return;
			}

			console.log(`[wsController] Dispatching message type: ${type}`);
			const messageTypePrefix = type.split(".")[0];
			const handler = this.messageHandlers.get(messageTypePrefix);

			if (!handler) {
				console.error(`[wsController] No handler found for message type: ${type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "HANDLER_NOT_FOUND",
							message: `No handler for message type: ${type}`,
						},
					})
				);
				return;
			}

			await handler.handle(socket, { type, data }, sendMessage);
		} catch (error) {
			console.error("[wsController] Failed to process WebSocket message:", error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "MESSAGE_PROCESSING_ERROR",
						message: "Failed to process message",
					},
				})
			);
		}
	}

	public onClose(socket: WebSocket): void {
		console.log("[wsController] Client disconnected");
	}

	public onError(socket: WebSocket, error: Error): void {
		console.error("[wsController] WebSocket error:", error);
	}
}
