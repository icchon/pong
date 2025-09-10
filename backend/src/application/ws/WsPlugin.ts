import { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { RawData, WebSocket } from "ws";
import { DisconnectionHandler } from "./handlers/DisconnectionHandler";

// userIdとroomIdを持つ拡張WebSocketインターフェース
interface AuthenticatedWebSocket extends WebSocket {
	userId?: number;
	roomId?: number;
}

export function createWebSocketRoutes(fastify: FastifyInstance) {
	return fp(async (fastify: FastifyInstance) => {
		const wsController = fastify.wsController;
		const wsService = fastify.wsService;

		// DisconnectionHandlerを作成してwsControllerに設定
		const disconnectionHandler = new DisconnectionHandler(
			fastify.gameManager,
			fastify.roomService
		);
		wsController.setDisconnectionHandler(disconnectionHandler);

		// Tournament room WebSocket route (for future implementation)
		fastify.get(
			"/api/ws/tournament/room",
			{ websocket: true },
			async (connection: any, req: FastifyRequest) => {
				try {
					console.log("WebSocket connection established on /api/ws/tournament/room");

					const socket: AuthenticatedWebSocket = connection;

					// roomMatchingIdをクエリパラメータ(roomId)から取得
					const roomIdStr = (req.query as { roomId?: string }).roomId;
					if (roomIdStr) {
						const roomMatchingId = parseInt(roomIdStr, 10);
						if (!isNaN(roomMatchingId)) {
							socket.roomId = roomMatchingId; // Note: This is actually roomMatchingId
						}
					}

					// JWT認証（duelと同じ処理）
					try {
						await (req as any).jwtVerify();
						const user = (req as any).user;
						if (user?.userId) {
							socket.userId = user.userId;
							console.log(
								"WebSocket authenticated user from query:",
								socket.userId,
								"roomMatchingId:",
								socket.roomId
							);
						}
					} catch (error) {
						const token = (req.query as { token?: string }).token;
						if (token) {
							try {
								const decoded = fastify.jwt.verify(token) as { userId: number };
								(req as any).user = decoded;
								socket.userId = decoded.userId;
								console.log(
									"WebSocket authenticated user from query:",
									socket.userId,
									"roomId:",
									socket.roomId
								);
							} catch (queryError) {
								console.log(
									"WebSocket connection with invalid token in query:",
									queryError
								);
							}
						} else {
							console.log(
								"WebSocket connection without valid authentication:",
								error
							);
						}
					}

					// まず接続処理を行ってからクライアントを追加
					await wsController.onConnection(
						socket,
						wsService.sendMessage,
						fastify.roomService,
						fastify.gameManager,
						disconnectionHandler,
						(fastify as any).userRepository
					);

					// 接続処理完了後にクライアントを追加
					if (socket.userId) {
						wsService.addClient(socket, socket.userId);
					} else {
						wsService.addClient(socket);
					}

					socket.on("message", (message: RawData) => {
						console.log(
							`[wsPlugin] Tournament - Received message from userId: ${socket.userId}`
						);
						wsController.onMessage(socket, message, wsService.sendMessage);
					});

					socket.on("close", (code: number, reason: any) => {
						console.log(
							`[wsPlugin] Tournament - WebSocket connection closed for userId: ${socket.userId}, code: ${code}`
						);
						wsService.removeClient(socket);
						// 特定のコード（4001: 新接続, 4000: 再参加失敗, 4003: 無効状態）は disconnect handler を呼ばない
						if (code !== 4001 && code !== 4000 && code !== 4003) {
							wsController.onClose(socket);
						}
					});

					socket.on("error", (error: Error) => {
						console.error(
							`[wsPlugin] Tournament - WebSocket error for userId: ${socket.userId}:`,
							error
						);
						wsController.onError(socket, error);
						wsService.removeClient(socket);
					});
				} catch (error) {
					console.error("[wsPlugin] Tournament - WebSocket handler error:", error);
				}
			}
		);

		// Duel room WebSocket route
		fastify.get(
			"/api/ws/duel/room",
			{ websocket: true },
			async (connection: any, req: FastifyRequest) => {
				try {
					console.log("WebSocket connection established on /api/ws/duel/room");

					const socket: AuthenticatedWebSocket = connection;

					// roomMatchingIdをクエリパラメータ(roomId)から取得
					const roomIdStr = (req.query as { roomId?: string }).roomId;
					if (roomIdStr) {
						const roomMatchingId = parseInt(roomIdStr, 10);
						if (!isNaN(roomMatchingId)) {
							socket.roomId = roomMatchingId; // Note: This is actually roomMatchingId
						}
					}

					// JWT認証
					try {
						// WebSocket接続時のJWT検証
						await (req as any).jwtVerify();
						const user = (req as any).user;
						if (user?.userId) {
							socket.userId = user.userId;
							console.log(
								"WebSocket authenticated user from query:",
								socket.userId,
								"roomMatchingId:",
								socket.roomId
							);
						}
					} catch (error) {
						const token = (req.query as { token?: string }).token;
						if (token) {
							try {
								const decoded = fastify.jwt.verify(token) as { userId: number };
								(req as any).user = decoded;
								socket.userId = decoded.userId;
								console.log(
									"WebSocket authenticated user from query:",
									socket.userId,
									"roomId:",
									socket.roomId
								);
							} catch (queryError) {
								console.log(
									"WebSocket connection with invalid token in query:",
									queryError
								);
							}
						} else {
							console.log(
								"WebSocket connection without valid authentication:",
								error
							);
						}
					}

					// まず接続処理を行ってからクライアントを追加
					await wsController.onConnection(
						socket,
						wsService.sendMessage,
						fastify.roomService,
						fastify.gameManager,
						disconnectionHandler,
						(fastify as any).userRepository
					);

					// 接続処理完了後にクライアントを追加
					if (socket.userId) {
						wsService.addClient(socket, socket.userId);
					} else {
						wsService.addClient(socket);
					}

					socket.on("message", (message: RawData) => {
						console.log(`[wsPlugin] Received message from userId: ${socket.userId}`);
						wsController.onMessage(socket, message, wsService.sendMessage);
					});

					socket.on("close", (code: number, reason: any) => {
						console.log(
							`[wsPlugin] WebSocket connection closed for userId: ${socket.userId}, code: ${code}`
						);
						wsService.removeClient(socket);
						// 特定のコード（4001: 新接続, 4000: 再参加失敗, 4003: 無効状態）は disconnect handler を呼ばない
						if (code !== 4001 && code !== 4000 && code !== 4003) {
							wsController.onClose(socket);
						}
					});

					socket.on("error", (error: Error) => {
						console.error(
							`[wsPlugin] WebSocket error for userId: ${socket.userId}:`,
							error
						);
						wsController.onError(socket, error);
						wsService.removeClient(socket);
					});
				} catch (error) {
					console.error("[wsPlugin] WebSocket handler error:", error);
				}
			}
		);

		// Temporary WebSocket test route
		fastify.get("/api/ws/test", { websocket: true }, (connection, req) => {
			console.log("[wsPlugin] WebSocket test connection established on /api/ws/test");
			connection.on("message", (message: Buffer) => {
				console.log(`[wsPlugin] Test Received message: ${message}`);
				connection.send("Echo: " + message);
			});
			connection.on("close", () => {
				console.log("[wsPlugin] Test WebSocket connection closed");
			});
			connection.on("error", (error) => {
				console.error("[wsPlugin] Test WebSocket error:", error);
			});
		});
	});
}
