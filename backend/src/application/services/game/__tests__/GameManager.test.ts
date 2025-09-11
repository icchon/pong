import { GameManager } from "../GameManager";
import { IUserRepository } from "../../../../domain/repositories/IUserRepository";
import { IRoomRepository } from "../../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../../domain/repositories/IGameSettingsRepository";
import { WsService } from "../../../ws/WsService";
import { Room } from "../../../../domain/entities/Room";
import { User } from "../../../../domain/entities/User"; // Import User

describe("GameManager", () => {
	let mockUserRepository: jest.Mocked<IUserRepository>;
	let mockWsService: jest.Mocked<WsService>;
	let mockRoomRepository: jest.Mocked<IRoomRepository>;
	let mockGameSettingsRepository: jest.Mocked<IGameSettingsRepository>;
	let gameManager: GameManager;

	beforeEach(() => {
		mockUserRepository = {
			findById: jest.fn(),
		} as any;
		mockWsService = {
			sendMessageToUser: jest.fn(),
		} as any;
		mockRoomRepository = {
			findByRoomId: jest.fn(),
			update: jest.fn(),
			updateParticipantReadyStatus: jest.fn(),
		} as any;
		mockGameSettingsRepository = {
			findByRoomId: jest.fn().mockResolvedValue({ ball_speed: 10 }),
		} as any;
		gameManager = new GameManager(
			mockUserRepository,
			mockWsService,
			mockRoomRepository,
			mockGameSettingsRepository
		);
	});

	it("onGameFinished should reset room status to waiting and participants to not ready", async () => {
		const roomId = 1;
		// Create User instances
		const user1 = new User(1, "player1", "created_at_str", "updated_at_str", "identifier1");
		user1.is_ready = true; // Set is_ready for the test
		const user2 = new User(2, "player2", "created_at_str", "updated_at_str", "identifier2");
		user2.is_ready = true; // Set is_ready for the test

		const participants = [user1, user2]; // Use User instances

		// Pass participants directly to the Room constructor
		const room = new Room(
			roomId,
			"duel",
			"in_progress",
			1,
			2,
			false,
			123,
			new Date(),
			null,
			participants
		);

		mockRoomRepository.findByRoomId.mockResolvedValue(room);
		mockRoomRepository.update.mockResolvedValue(true);
		mockRoomRepository.updateParticipantReadyStatus.mockResolvedValue(true);

		// Access private method for testing
		await (gameManager as any).onGameFinished(roomId);

		expect(mockRoomRepository.findByRoomId).toHaveBeenCalledWith(roomId);
		expect(room.status).toBe("waiting");
		expect(room.finished_at).toBeNull();
		expect(mockRoomRepository.update).toHaveBeenCalledWith(room);
		expect(mockRoomRepository.updateParticipantReadyStatus).toHaveBeenCalledWith(
			roomId,
			1,
			false
		);
		expect(mockRoomRepository.updateParticipantReadyStatus).toHaveBeenCalledWith(
			roomId,
			2,
			false
		);
		expect(mockWsService.sendMessageToUser).toHaveBeenCalledTimes(2);
	});
});
