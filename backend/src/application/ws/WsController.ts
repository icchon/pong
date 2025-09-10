import { WebSocket, RawData } from "ws";
// import type { ClientMessage } from "@pong/shared/types/events";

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

interface DisconnectionHandler {
	handleDisconnection(socket: AuthenticatedWebSocket): Promise<void>;
}

export class WsController {
	private messageHandlers: Map<string, MessageHandler> = new Map();
	private disconnectionHandler?: DisconnectionHandler;

	public registerHandler(messageType: string, handler: MessageHandler): void {
		this.messageHandlers.set(messageType, handler);
	}

	public setDisconnectionHandler(handler: DisconnectionHandler): void {
		this.disconnectionHandler = handler;

		// RoomHandlerにもDisconnectionHandlerを設定
		const roomHandler = this.messageHandlers.get("room");
		if (roomHandler && "setDisconnectionHandler" in roomHandler) {
			(roomHandler as any).setDisconnectionHandler(handler);
		}
	}

	public async onConnection(
		socket: WebSocket,
		sendMessage: (socket: WebSocket, message: string) => void,
		roomService?: any,
		gameManager?: any,
		disconnectionHandler?: any,
		userRepository?: any
	): Promise<void> {
		sendMessage(
			socket,
			JSON.stringify({
				type: "welcome",
				data: { message: "Welcome! You are now connected to WebSocket server." },
			})
		);

		// WebSocket接続時に現在のルーム状態を送信
		const authSocket = socket as AuthenticatedWebSocket;
		if (authSocket.roomId && roomService) {
			// 再接続時に遅延切断処理をキャンセル
			if (disconnectionHandler && authSocket.userId) {
				const room = await roomService.findRoomByMatchingId(authSocket.roomId, "duel");
				if (room) {
					disconnectionHandler.cancelPendingDisconnect(authSocket.userId, room.room_id);
				}
			}

			try {
				// まず duel タイプで検索、見つからない場合は tournament で検索
				let room = await roomService.findRoomByMatchingId(authSocket.roomId, "duel");
				if (!room) {
					room = await roomService.findRoomByMatchingId(authSocket.roomId, "tournament");
				}

				if (room) {
					// ナビゲーション退出したユーザーは再接続を拒否
					console.log(
						`[wsController] Checking navigation leave for user ${authSocket.userId}, room ${room.room_id}`
					);
					if (
						disconnectionHandler &&
						disconnectionHandler.isNavigationLeave(authSocket.userId, room.room_id)
					) {
						console.log(
							`[wsController] User ${authSocket.userId} attempted to reconnect after navigation leave - connection rejected`
						);
						socket.close(4004, "Reconnection not allowed after navigation leave");
						return;
					}
					console.log(
						`[wsController] User ${authSocket.userId} navigation check passed, proceeding with connection`
					);

					// ユーザーがルームに参加しているかチェック
					const isUserInRoom = room.participants.some(
						(p: any) => p.user_id === authSocket.userId
					);

					if (!isUserInRoom) {
						// ユーザーがルームに参加していない場合の処理
						// 待機中の場合のみ自動参加を許可、ゲーム中は参加を拒否
						if (room.status === "waiting" && userRepository && !room.isFull()) {
							const user = await userRepository.findById(authSocket.userId);
							if (user) {
								try {
									// より安全な再参加メソッドを使用
									const joinResult = await roomService.rejoinRoomSafely(
										room.room_id,
										user
									);
									if (joinResult) {
										console.log(
											`[wsController] Auto-rejoined user ${authSocket.userId} to room ${room.room_id} after reload`
										);
										// 更新されたルーム情報を再取得
										room =
											(await roomService.findRoomByMatchingId(
												authSocket.roomId,
												room.game_type === "duel" ? "duel" : "tournament"
											)) || room;
									} else {
										console.error(
											`[wsController] Failed to rejoin user ${authSocket.userId} to room ${room.room_id}`
										);
										socket.close(4000, "Failed to rejoin room");
										return;
									}
								} catch (error) {
									console.error(
										`[wsController] Error during rejoin for user ${authSocket.userId} to room ${room.room_id}:`,
										error
									);
									// 参加に失敗した場合はWebSocket接続を閉じる
									socket.close(4000, "Failed to rejoin room");
									return;
								}
							}
						} else {
							// 待機中でない場合、または満員の場合はWebSocket接続を拒否
							console.warn(
								`[wsController] User ${authSocket.userId} attempted to connect to room ${room.room_id} in invalid state (status: ${room.status}, full: ${room.isFull()})`
							);
							socket.close(4003, "Invalid room state for connection");
							return;
						}
					}

					// 現在進行中のゲームがあるかチェック
					if (room.status === "in_progress" && gameManager) {
						console.log(
							`[wsController] Room ${room.room_id} is in progress, checking for active game`
						);
						const gameState = gameManager.getGameState(room.room_id);
						if (gameState) {
							// ゲーム中の場合、実際のゲーム状態でgame.startメッセージを送信
							const gameStartMessage = {
								type: "game.start",
								data: { ball: gameState.ball },
							};
							sendMessage(socket, JSON.stringify(gameStartMessage));
							console.log(
								`[wsController] Sent game.start message for ongoing game in room ${room.room_id}`
							);

							// 少し遅延してゲームレンダーデータも送信（game.startが先に処理されるように）
							setTimeout(() => {
								const gameRenderMessage = {
									type: "game.render",
									data: gameState,
								};
								sendMessage(socket, JSON.stringify(gameRenderMessage));
								console.log(
									`[wsController] Sent current game.render data for room ${room.room_id}`
								);
							}, 100);
						} else {
							console.warn(
								`[wsController] Room ${room.room_id} is in_progress but no active game found, treating as waiting room`
							);
							// ゲーム状態がない場合はルームを待機状態にリセット
							room.status = "waiting";
							await roomService.updateRoomStatus(room.room_id, "waiting");
							roomService.broadcastRoomStatus(room);
						}
					} else {
						// 待機中の場合、接続したクライアントに現在のルーム状態を送信
						console.log(
							`[wsController] Room ${room.room_id} is in waiting state, sending current room status`
						);

						const roomStatusMessage = {
							type: "room.status",
							data: {
								players: room.participants.map((p: any) => ({
									id: p.user_id.toString(),
									name: p.name,
									ready: p.is_ready || false,
								})),
								ownerId: room.owner_id?.toString(),
								isRandom: room.is_random,
								gameSettings: {
									ballSpeed: 5, // Default ball speed - should be loaded from database
								},
							},
						};
						// 即座に送信
						sendMessage(socket, JSON.stringify(roomStatusMessage));

						// さらに少し遅延して再送信（クライアントのメッセージリスナーが確実に準備されるまで）
						setTimeout(() => {
							sendMessage(socket, JSON.stringify(roomStatusMessage));
						}, 200);
					}
				} else {
					console.warn(
						`[wsController] No room found for roomMatchingId: ${authSocket.roomId}`
					);
				}
			} catch (error) {
				console.error("[wsController] Error sending room status on connection:", error);
			}
		}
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

	public async onClose(socket: WebSocket): Promise<void> {
		const authSocket = socket as AuthenticatedWebSocket;
		console.log(
			`[wsController] Client disconnected: userId=${authSocket.userId}, roomId=${authSocket.roomId}`
		);

		if (this.disconnectionHandler && authSocket.userId && authSocket.roomId) {
			try {
				await this.disconnectionHandler.handleDisconnection(authSocket);
			} catch (error) {
				console.error("[wsController] Error handling disconnection:", error);
			}
		}
	}

	public async onError(socket: WebSocket, error: Error): Promise<void> {
		const authSocket = socket as AuthenticatedWebSocket;
		console.error(`[wsController] WebSocket error for userId=${authSocket.userId}:`, error);

		// エラー時も切断として処理
		await this.onClose(socket);
	}
}
