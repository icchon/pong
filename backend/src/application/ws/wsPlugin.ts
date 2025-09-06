import { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { WsController } from "./wsController";
import { WsService } from "./wsService";
import { RawData } from "ws";

export function createWebSocketRoutes(fastify: FastifyInstance) {
	return wsPlugin;
}

async function wsPlugin(fastify: FastifyInstance) {
	fastify.get("/api/ws", { websocket: true }, async (connection: any, req) => {
		try {
			console.log("WebSocket connection established");

			// JWT認証
			let userId: number | undefined;
			try {
				// WebSocket接続時のJWT検証
				await (req as any).jwtVerify();
				const user = (req as any).user;
				userId = user?.user_id;
				console.log("WebSocket authenticated user:", userId, "name:", user?.name);
			} catch (error) {
				console.log("WebSocket connection without valid authentication:", error);
				console.log("Headers:", req.headers);
				console.log("Cookies:", (req as any).cookies);
			}

			//fastifyが提供するconnectionオブジェクトを使用し、ソケットを作成
			const socket = connection;

			if (!socket) {
				console.error("Socket is null or undefined");
				return;
			}

			wsService.addClient(socket, userId);
			wsController.onConnection(socket, wsService.sendMessage);

					socket.on("message", (message: RawData) => {
						console.log(`[wsPlugin] Received message from userId: ${userId}`);
						wsController.onMessage(socket, message, wsService.sendMessage);
					});

					socket.on("close", (code: number, reason: any) => {
						console.log(`[wsPlugin] WebSocket connection closed for userId: ${userId}, code: ${code}`);
						wsController.onClose(socket);
						wsService.removeClient(socket);
						connectionManager.remove(userId);
					});

					socket.on("error", (error: Error) => {
						console.error(`[wsPlugin] WebSocket error for userId: ${userId}:`, error);
						wsController.onError(socket, error);
						wsService.removeClient(socket);
						connectionManager.remove(userId);
					});
				} catch (error) {
					console.error("[wsPlugin] WebSocket handler error:", error);
				}
			}
		);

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
	}
	return fp(wsPlugin);
}