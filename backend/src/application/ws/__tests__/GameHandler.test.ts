import { GameHandler } from "../GameHandler";
import { GameManager } from "../../services/game/GameManager";
import { ConnectionManager } from "../../services/game/ConnectionManager";
import { WsService } from "../wsService";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { User } from "../../../domain/entities/User";
import { ClientMessage } from "@pong/shared/types/events";
import { GameEventData } from "@pong/shared/types/game";

describe("GameHandler", () => {
	it("should call gameManager.handlePlayerInput when a game.event is received", async () => {
		// Arrange
		const mockUserRepository: jest.Mocked<IUserRepository> = {
			findById: jest.fn().mockResolvedValue(new User(1, "test", new Date().toISOString(), new Date().toISOString(), "test")),
			create: jest.fn(),
			update: jest.fn(),
			findByIdentifier: jest.fn(),
			delete: jest.fn(),
		};
		const connectionManager = new ConnectionManager();
		const wsService = new WsService();
		const gameManager = new GameManager(connectionManager, mockUserRepository, wsService);
		const gameHandler = new GameHandler(gameManager, connectionManager);

		const mockSocket: any = {};
		const userId = 1;
		const roomId = 1;
		connectionManager.add(userId, roomId, mockSocket);

		const message: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 37, // ArrowLeft
				key_event: "keydown",
			} as GameEventData,
		};

		const gameManagerSpy = jest.spyOn(gameManager, "handlePlayerInput");

		// Act
		await gameHandler.handle(mockSocket, message, () => {});

		// Assert
		expect(gameManagerSpy).toHaveBeenCalledWith(roomId, {
			playerId: userId,
			keycode: 37,
			type: "keydown",
		});
	});
});
