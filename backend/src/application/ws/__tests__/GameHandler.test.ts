import { GameHandler } from "../GameHandler";
import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";
import { ClientMessage } from "@pong/shared/types/events";
import { GameEventData } from "@pong/shared/types/game";
import { WebSocket } from "ws";

// AuthenticatedWebSocketインターフェースをテストでも定義
interface AuthenticatedWebSocket extends WebSocket {
    userId?: number;
    roomId?: number;
}

describe("GameHandler", () => {
	it("should call gameManager.handlePlayerInput when a game.event is received", async () => {
		// 準備
        const mockGameManager: jest.Mocked<GameManager> = {
            handlePlayerInput: jest.fn(),
        } as any;

        const mockRoomService: jest.Mocked<RoomService> = {
            setPlayerReadyByMatchingId: jest.fn(),
            findRoomByMatchingId: jest.fn().mockResolvedValue({ room_id: 1 }),
        } as any;

		const gameHandler = new GameHandler(mockGameManager, mockRoomService);

		const mockSocket = {} as AuthenticatedWebSocket;
		const userId = 1;
		const roomId = 1;
        mockSocket.userId = userId;
        mockSocket.roomId = roomId;

		const message: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 37, // 左矢印キー
				key_event: "keydown",
			} as GameEventData,
		};

		// 実行
		await gameHandler.handle(mockSocket, message, () => {});

		// 検証
		expect(mockGameManager.handlePlayerInput).toHaveBeenCalledWith(roomId, {
			playerId: userId,
			keycode: 37,
			type: "keydown",
		});
	});

	it("should call gameManager.handleSurrender when a game.surrender is received", async () => {
		// 準備
        const mockGameManager: jest.Mocked<GameManager> = {
            handleSurrender: jest.fn(),
        } as any;

        const mockRoomService: jest.Mocked<RoomService> = {
            setPlayerReadyByMatchingId: jest.fn(),
            findRoomByMatchingId: jest.fn().mockResolvedValue({ room_id: 1 }),
        } as any;

		const gameHandler = new GameHandler(mockGameManager, mockRoomService);

		const mockSocket = {} as AuthenticatedWebSocket;
		const userId = 1;
		const roomId = 1;
        mockSocket.userId = userId;
        mockSocket.roomId = roomId;

		const message: ClientMessage = {
			type: "game.surrender",
			data: {},
		};

		// 実行
		await gameHandler.handle(mockSocket, message, () => {});

		// 検証
		expect(mockGameManager.handleSurrender).toHaveBeenCalledWith(roomId, userId);
	});
});