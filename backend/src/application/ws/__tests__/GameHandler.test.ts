import { GameHandler } from "../GameHandler";
import { GameManager } from "../../services/game/GameManager";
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
		// Arrange
        const mockGameManager: jest.Mocked<GameManager> = {
            handlePlayerInput: jest.fn(),
        } as any;

		const gameHandler = new GameHandler(mockGameManager);

		const mockSocket = {} as AuthenticatedWebSocket;
		const userId = 1;
		const roomId = 1;
        mockSocket.userId = userId;
        mockSocket.roomId = roomId;

		const message: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 37, // ArrowLeft
				key_event: "keydown",
			} as GameEventData,
		};

		// Act
		await gameHandler.handle(mockSocket, message, () => {});

		// Assert
		expect(mockGameManager.handlePlayerInput).toHaveBeenCalledWith(roomId, {
			playerId: userId,
			keycode: 37,
			type: "keydown",
		});
	});
});