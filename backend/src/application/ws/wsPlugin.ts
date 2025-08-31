import { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { WsController } from "./wsController";
import { WsService } from "./wsService";
import { RawData } from "ws";
import { ConnectionManager } from "../services/game/ConnectionManager";

export function createWebSocketPlugin(
	wsService: WsService,
	connectionManager: ConnectionManager,
	wsController: WsController
) {
	async function wsPlugin(fastify: FastifyInstance) {
		fastify.get(
			"/api/ws",
			{ websocket: true, onRequest: [fastify.authenticate] },
			(connection: any, req: FastifyRequest) => {
				const socket = connection;
				const { userId } = req.user as { userId: number };
				const { roomId } = req.query as { roomId: string };
				console.log("/api/ws nikimasita");
				try {
					if (!socket) {
						console.error("[wsPlugin] Socket is null or undefined");
						return;
					}

					if (!userId || !roomId) {
						console.error("[wsPlugin] userId or roomId is missing");
						// TODO: send error message to client
						return;
					}

					console.log(`[wsPlugin] WebSocket connection established for userId: ${userId}, roomId: ${roomId}`);

					connectionManager.add(userId, parseInt(roomId), socket);

					wsService.addClient(socket);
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