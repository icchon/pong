import { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { RawData, WebSocket } from "ws";

// userIdとroomIdを持つ拡張WebSocketインターフェース
interface AuthenticatedWebSocket extends WebSocket {
    userId?: number;
    roomId?: number;
}

export function createWebSocketRoutes(fastify: FastifyInstance) {
	return fp(async (fastify: FastifyInstance) => {
		const wsController = fastify.wsController;
		const wsService = fastify.wsService;

		fastify.get("/api/ws", { websocket: true }, async (connection: any, req: FastifyRequest) => {
			try {
				console.log("WebSocket connection established");

				const socket: AuthenticatedWebSocket = connection;

				// roomIdをクエリパラメータから取得
				const roomIdStr = (req.query as { roomId?: string }).roomId;
				if (roomIdStr) {
					const roomId = parseInt(roomIdStr, 10);
					if (!isNaN(roomId)) {
						socket.roomId = roomId;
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
							"WebSocket authenticated user:",
							socket.userId,
							"name:",
							user?.name,
							"roomId:",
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
							console.log("WebSocket connection with invalid token in query:", queryError);
						}
					} else {
						console.log("WebSocket connection without valid authentication:", error);
					}
				}

				wsService.addClient(socket, socket.userId);
				wsController.onConnection(socket, wsService.sendMessage);

				socket.on("message", (message: RawData) => {
					console.log(`[wsPlugin] Received message from userId: ${socket.userId}`);
					wsController.onMessage(socket, message, wsService.sendMessage);
				});

				socket.on("close", (code: number, reason: any) => {
					console.log(`[wsPlugin] WebSocket connection closed for userId: ${socket.userId}, code: ${code}`);
					wsController.onClose(socket);
					wsService.removeClient(socket);
				});

				socket.on("error", (error: Error) => {
					console.error(`[wsPlugin] WebSocket error for userId: ${socket.userId}:`, error);
					wsController.onError(socket, error);
					wsService.removeClient(socket);
				});
			} catch (error) {
				console.error("[wsPlugin] WebSocket handler error:", error);
			}
		});

		// Temporary WebSocket test route
		fastify.get('/api/ws/test', { websocket: true }, (connection, req) => {
			console.log('[wsPlugin] WebSocket test connection established on /api/ws/test');
			connection.on('message', (message: Buffer) => {
				console.log(`[wsPlugin] Test Received message: ${message}`);
				connection.send('Echo: ' + message);
			});
			connection.on('close', () => {
				console.log('[wsPlugin] Test WebSocket connection closed');
			});
			connection.on('error', error => {
				console.error('[wsPlugin] Test WebSocket error:', error);
			});
		});
	});
}
