import { WebSocket, RawData } from "ws";
import { GameManager } from "../services/game/GameManager";
import { RoomService } from "../services/game/RoomService";
import { IUserRepository } from "../../domain/repositories/IUserRepository";
import { DisconnectionHandler } from "./handlers/DisconnectionHandler";
import { AuthenticatedWebSocket } from "./WsPlugin";
import type { TournamentGameManager } from "../services/game/TournamentGameManager";
import logger from "../../infrastructure/logging/logging";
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
	private disconnectionHandler?: DisconnectionHandler;
	private tournamentGameManager?: TournamentGameManager;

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

	public setTournamentGameManager(tournamentGameManager: TournamentGameManager): void {
		this.tournamentGameManager = tournamentGameManager;
	}

	public async onConnection(
		socket: WebSocket,
		sendMessage: (socket: WebSocket, message: string) => void,
		roomService: RoomService,
		gameManager: GameManager,
		disconnectionHandler: DisconnectionHandler,
		userRepository: IUserRepository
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
		if (authSocket.roomId) {
			// 遅延処理は削除済み - 即座に処理するためキャンセル不要

			try {
				// まず duel タイプで検索、見つからない場合は tournament で検索
				let room = await roomService.findRoomByMatchingId(authSocket.roomId, "duel");
				if (!room) {
					room = await roomService.findRoomByMatchingId(authSocket.roomId, "tournament");
				}

				if (room) {
					logger.debug(
						`User ${authSocket.userId} found in room ${room.room_id}, proceeding with connection`
					);

					// ユーザーがルームに参加しているかチェック
					const isUserInRoom = room.participants.some(
						(p: any) => p.user_id === authSocket.userId
					);

					if (!isUserInRoom) {
						// ユーザーがルームに参加していない場合の処理
						// 待機中の場合のみ自動参加を許可、ゲーム中は参加を拒否
						if (room.status === "waiting" && !room.isFull()) {
							const user = await userRepository.findById(authSocket.userId);
							if (user) {
								try {
									// より安全な再参加メソッドを使用
									const joinResult = await roomService.rejoinRoomSafely(
										room.room_id,
										user
									);
									if (joinResult) {
										logger.info(
											`Auto-rejoined user ${authSocket.userId} to room ${room.room_id} after reload`
										);
										// 更新されたルーム情報を再取得
										room =
											(await roomService.findRoomByMatchingId(
												authSocket.roomId,
												room.game_type === "duel" ? "duel" : "tournament"
											)) || room;
									} else {
										logger.error(
											`Failed to rejoin user ${authSocket.userId} to room ${room.room_id}`
										);
										socket.close(4000, "Failed to rejoin room");
										return;
									}
								} catch (error) {
									logger.error(
										`Error during rejoin for user ${authSocket.userId} to room ${room.room_id}:`,
										error
									);
									// 参加に失敗した場合はWebSocket接続を閉じる
									socket.close(4000, "Failed to rejoin room");
									return;
								}
							}
						} else {
							// 待機中でない場合、または満員の場合はWebSocket接続を拒否
							logger.warn(
								`User ${authSocket.userId} attempted to connect to room ${room.room_id} in invalid state (status: ${room.status}, full: ${room.isFull()})`
							);
							socket.close(4003, "Invalid room state for connection");
							return;
						}
					}

					// 現在進行中のゲームがあるかチェック
					if (room.status === "in_progress" && gameManager) {
						logger.debug(
							`Room ${room.room_id} is in progress, checking for active game`
						);
						const gameState = gameManager.getGameState(room.room_id);
						if (gameState) {
							// ゲーム中の場合、実際のゲーム状態でgame.startメッセージを送信
							const gameStartMessage = {
								type: "game.start",
								data: { ball: gameState.ball },
							};
							sendMessage(socket, JSON.stringify(gameStartMessage));
							logger.debug(
								`Sent game.start message for ongoing game in room ${room.room_id}`
							);

							// 少し遅延してゲームレンダーデータも送信（game.startが先に処理されるように）
							setTimeout(() => {
								const gameRenderMessage = {
									type: "game.render",
									data: gameState,
								};
								sendMessage(socket, JSON.stringify(gameRenderMessage));
								logger.debug(
									`Sent current game.render data for room ${room?.room_id}`
								);
							}, 100);
						} else if (
							authSocket.gameContext === "tournament" &&
							this.tournamentGameManager
						) {
							// トーナメントの場合、ゲーム状態がなくてもトーナメント状態を確認
							logger.debug(
								`Tournament room ${room.room_id} is in_progress, checking tournament state`
							);
							try {
								const tournamentStatus =
									await this.tournamentGameManager.getTournamentStatus(
										room.room_id
									);
								if (tournamentStatus) {
									// トーナメント状態を送信
									const tournamentStatusMessage = {
										type: "tournament.status",
										data: tournamentStatus,
									};
									sendMessage(socket, JSON.stringify(tournamentStatusMessage));
									logger.debug(
										`Sent tournament status for in-progress tournament:`,
										{
											status: tournamentStatus.status,
											current_round: tournamentStatus.current_round,
											current_match: tournamentStatus.current_match,
										}
									);

									// Also send tournament bracket data for spectators
									const tournamentBracket =
										await this.tournamentGameManager.getTournamentBracket(
											room.room_id
										);
									if (tournamentBracket) {
										const tournamentBracketMessage = {
											type: "tournament.bracket",
											data: tournamentBracket,
										};
										sendMessage(
											socket,
											JSON.stringify(tournamentBracketMessage)
										);
										logger.debug(
											`Sent tournament bracket for in-progress tournament`
										);
									}

									// もし現在のマッチのゲームが進行中の場合、game stateも送信
									const gameState = gameManager.getGameState(room.room_id);
									if (gameState) {
										logger.debug(
											`Found active game in tournament, sending game state`
										);
										const gameStartMessage = {
											type: "game.start",
											data: { ball: gameState.ball },
										};
										sendMessage(socket, JSON.stringify(gameStartMessage));

										setTimeout(() => {
											const gameRenderMessage = {
												type: "game.render",
												data: gameState,
											};
											sendMessage(socket, JSON.stringify(gameRenderMessage));
										}, 100);
									}
								} else {
									logger.warn(
										`Tournament room ${room.room_id} is in_progress but no tournament found`
									);
								}
							} catch (error) {
								logger.error(`Error getting tournament status:`, error);
							}
						} else {
							logger.warn(
								`Room ${room.room_id} is in_progress but no active game found, treating as waiting room`
							);
							// ゲーム状態がない場合はルームを待機状態にリセット
							room.status = "waiting";
							await roomService.updateRoomStatus(room.room_id, "waiting");
							roomService.broadcastRoomStatus(room);
						}
					} else {
						// 待機中の場合、接続したクライアントに現在のルーム状態を送信
						logger.debug(
							`Room ${room.room_id} is in waiting state, using broadcastRoomStatus to send proper ready states`
						);

						// トーナメントの場合の特別処理は、WsPluginで直接処理する方が適切
						logger.debug(`Game context: ${authSocket.gameContext}`);

						// トーナメントの場合、tournament statusも送信してフロントエンドが正しい画面を表示できるようにする
						if (authSocket.gameContext === "tournament" && this.tournamentGameManager) {
							logger.debug(
								`Tournament room detected, sending tournament status for state restoration`
							);
							try {
								const tournamentStatus =
									await this.tournamentGameManager.getTournamentStatus(
										room.room_id
									);
								if (tournamentStatus) {
									const tournamentStatusMessage = {
										type: "tournament.status",
										data: tournamentStatus,
									};
									sendMessage(socket, JSON.stringify(tournamentStatusMessage));
									logger.debug(`Sent tournament status for state restoration:`, {
										status: tournamentStatus.status,
										current_round: tournamentStatus.current_round,
										current_match: tournamentStatus.current_match,
									});
								}
							} catch (error) {
								logger.error(
									`Error getting tournament status for state restoration:`,
									error
								);
							}
						}

						// RoomService.broadcastRoomStatusを使って正しいready状態を送信
						roomService.broadcastRoomStatus(room);
					}
				} else {
					logger.warn(`No room found for roomMatchingId: ${authSocket.roomId}`);
				}
			} catch (error) {
				logger.error("[wsController] Error sending room status on connection:", error);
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
			logger.debug(`Received raw message: ${messageString}`);

			const parsedMessage: any = JSON.parse(messageString);
			const { type, data } = parsedMessage;

			if (!type) {
				logger.error("[wsController] Message type is missing", parsedMessage);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: { code: "INVALID_MESSAGE", message: "Message type is required" },
					})
				);
				return;
			}

			logger.debug(`Dispatching message type: ${type}`);
			const messageTypePrefix = type.split(".")[0];

			// game.* メッセージの場合、コンテキストに基づいてルーティング
			let handler = this.messageHandlers.get(messageTypePrefix);

			if (messageTypePrefix === "game") {
				const authSocket = socket as AuthenticatedWebSocket;
				const gameContext = authSocket.gameContext;

				if (gameContext === "duel") {
					handler = this.messageHandlers.get("duel");
					logger.debug(`Routing game.* message to duel handler`);
				} else if (gameContext === "tournament") {
					handler = this.messageHandlers.get("tournament");
					logger.debug(`Routing game.* message to tournament handler`);
				} else {
					logger.warn(
						`Unknown game context: ${gameContext}, falling back to prefix routing`
					);
				}
			}

			if (!handler) {
				logger.error(`No handler found for message type: ${type}`);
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
			logger.error("[wsController] Failed to process WebSocket message:", error);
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
		logger.debug(
			`Client disconnected: userId=${authSocket.userId}, roomId=${authSocket.roomId}`
		);

		if (this.disconnectionHandler && authSocket.userId && authSocket.roomId) {
			try {
				await this.disconnectionHandler.handleDisconnection(authSocket);
			} catch (error) {
				logger.error("[wsController] Error handling disconnection:", error);
			}
		}
	}

	public async onError(socket: WebSocket, error: Error): Promise<void> {
		const authSocket = socket as AuthenticatedWebSocket;
		logger.error(`WebSocket error for userId=${authSocket.userId}:`, error);

		// エラー時も切断として処理
		await this.onClose(socket);
	}
}
