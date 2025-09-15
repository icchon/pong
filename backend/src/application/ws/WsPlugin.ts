import { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { RawData, WebSocket } from "ws";
import { DisconnectionHandler } from "./handlers/DisconnectionHandler";
import { WsController } from "./WsController";
import { WsService } from "./WsService";
import { GameManager } from "../services/game/GameManager";
import { TournamentGameManager } from "../services/game/TournamentGameManager";
import { RoomService } from "../services/game/RoomService";
import { IUserRepository } from "../../domain/repositories/IUserRepository";
import logger from "../../infrastructure/logging/logging";

// userIdとroomIdを持つ拡張WebSocketインターフェース
export interface AuthenticatedWebSocket extends WebSocket {
	userId: number;
	roomId?: number;
	gameContext?: "duel" | "tournament"; // コンテキスト情報を追加
}

export function createWebSocketRoutes(
	fastify: FastifyInstance,
	wsController: WsController,
	wsService: WsService,
	gameManager: GameManager,
	roomService: RoomService,
	userRepository: IUserRepository,
	tournamentGameManager?: TournamentGameManager
) {
	return fp(async (fastify: FastifyInstance) => {
		// DisconnectionHandlerを作成してwsControllerに設定
		const disconnectionHandler = new DisconnectionHandler(
			gameManager,
			roomService,
			tournamentGameManager
		);
		wsController.setDisconnectionHandler(disconnectionHandler);

		// Tournament room WebSocket route (for future implementation)
		fastify.get(
			"/api/ws/tournament/room",
			{ websocket: true },
			async (connection: any, req: FastifyRequest) => {
				try {
					logger.info("WebSocket connection established on /api/ws/tournament/room");

					const socket: AuthenticatedWebSocket = connection;

					// roomMatchingIdをクエリパラメータ(roomId)から取得
					const roomIdStr = (req.query as { roomId?: string }).roomId;
					if (roomIdStr) {
						const roomMatchingId = parseInt(roomIdStr, 10);
						if (!isNaN(roomMatchingId)) {
							socket.roomId = roomMatchingId; // Note: This is actually roomMatchingId
							socket.gameContext = "tournament"; // Tournament WebSocketエンドポイント
						} else {
							console.log("WebSocket connection with invalid roomId");
							return;
						}
					} else {
						console.log("WebSocket connection with invalid roomId");
						return;
					}

					// サブプロトコルからトークンを抽出
					const protocols = (connection as any).protocol || (connection as any).protocols;
					console.log(
						"DEBUG: WebSocket protocols received:",
						protocols,
						typeof protocols
					);
					let token: string | null = null;

					if (Array.isArray(protocols)) {
						// 複数のプロトコルがある場合
						console.log("DEBUG: Protocols is array:", protocols);
						const bearerProtocol = protocols.find((p: string) =>
							p.startsWith("Bearer.")
						);
						if (bearerProtocol) {
							token = bearerProtocol.substring("Bearer.".length);
							console.log(
								"DEBUG: Found Bearer protocol:",
								bearerProtocol.substring(0, 20) + "..."
							);
						}
					} else if (typeof protocols === "string" && protocols.startsWith("Bearer.")) {
						// 単一のプロトコル
						console.log(
							"DEBUG: Protocols is string:",
							protocols.substring(0, 20) + "..."
						);
						token = protocols.substring("Bearer.".length);
					} else {
						console.log("DEBUG: No Bearer protocol found. Protocols:", protocols);
					}

					if (token) {
						try {
							const decoded = fastify.jwt.verify(token) as { userId: number };
							(req as any).user = decoded;
							socket.userId = decoded.userId;
							console.log(
								"WebSocket authenticated user from subprotocol:",
								socket.userId,
								"roomId:",
								socket.roomId
							);
						} catch (protocolError) {
							console.log(
								"WebSocket connection with invalid token in subprotocol:",
								protocolError
							);
							return;
						}
					} else {
						console.log(
							"WebSocket connection without valid authentication in subprotocol"
						);
						return;
					}

					// まずクライアントを追加してから接続処理を行う
					wsService.addClient(socket, socket.userId);

					// クライアント追加後に接続処理を実行
					await wsController.onConnection(
						socket,
						wsService.sendMessage,
						roomService,
						gameManager,
						disconnectionHandler,
						userRepository
					);

					// トーナメント接続時の特別処理は削除
					// (trounamentGameManager依存を排除)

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
					logger.error("[wsPlugin] Tournament - WebSocket handler error:", error);
				}
			}
		);

		// Duel room WebSocket route
		fastify.get(
			"/api/ws/duel/room",
			{ websocket: true },
			async (connection: any, req: FastifyRequest) => {
				try {
					logger.info("WebSocket connection established on /api/ws/duel/room");

					const socket: AuthenticatedWebSocket = connection;

					// roomMatchingIdをクエリパラメータ(roomId)から取得
					console.log("DEBUG: req.query =", req.query);
					const roomIdStr = (req.query as { roomId?: string }).roomId;
					console.log("DEBUG: roomIdStr =", roomIdStr);
					if (roomIdStr) {
						const roomMatchingId = parseInt(roomIdStr, 10);
						if (!isNaN(roomMatchingId)) {
							socket.roomId = roomMatchingId; // Note: This is actually roomMatchingId
							socket.gameContext = "duel"; // Duel WebSocketエンドポイント
						} else {
							console.log("WebSocket connection with invalid roomId");
							return;
						}
					} else {
						console.log("WebSocket connection with invalid roomId");
						return;
					}

					// JWT認証
					// サブプロトコルからトークンを抽出
					const protocols = (connection as any).protocol || (connection as any).protocols;
					console.log(
						"DEBUG: WebSocket protocols received:",
						protocols,
						typeof protocols
					);
					let token: string | null = null;

					if (Array.isArray(protocols)) {
						// 複数のプロトコルがある場合
						console.log("DEBUG: Protocols is array:", protocols);
						const bearerProtocol = protocols.find((p: string) =>
							p.startsWith("Bearer.")
						);
						if (bearerProtocol) {
							token = bearerProtocol.substring("Bearer.".length);
							console.log(
								"DEBUG: Found Bearer protocol:",
								bearerProtocol.substring(0, 20) + "..."
							);
						}
					} else if (typeof protocols === "string" && protocols.startsWith("Bearer.")) {
						// 単一のプロトコル
						console.log(
							"DEBUG: Protocols is string:",
							protocols.substring(0, 20) + "..."
						);
						token = protocols.substring("Bearer.".length);
					} else {
						console.log("DEBUG: No Bearer protocol found. Protocols:", protocols);
					}

					if (token) {
						try {
							const decoded = fastify.jwt.verify(token) as { userId: number };
							(req as any).user = decoded;
							socket.userId = decoded.userId;
							console.log(
								"WebSocket authenticated user from subprotocol:",
								socket.userId,
								"roomId:",
								socket.roomId
							);
						} catch (protocolError) {
							console.log(
								"WebSocket connection with invalid token in subprotocol:",
								protocolError
							);
							return;
						}
					} else {
						console.log(
							"WebSocket connection without valid authentication in subprotocol"
						);
						return;
					}

					// まず接続処理を行ってからクライアントを追加
					await wsController.onConnection(
						socket,
						wsService.sendMessage,
						roomService,
						gameManager,
						disconnectionHandler,
						userRepository
					);

					// 接続処理完了後にクライアントを追加
					wsService.addClient(socket, socket.userId);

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
	});
}
