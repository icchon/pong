import { GameStartService } from "../GameStartService";
import { IRoomRepository } from "../../../../domain/repositories/IRoomRepository";
import { IMatchRepository } from "../../../../domain/repositories/IMatchRepository";
import { IGameSettingsRepository } from "../../../../domain/repositories/IGameSettingsRepository";
import { IUnitOfWork } from "../../../IUnitOfWork";
import { GameManager } from "../GameManager";
import { Room } from "../../../../domain/entities/Room";
import { User } from "../../../../domain/entities/User";
import { Match } from "../../../../domain/entities/Match";
import { ok, err } from "neverthrow";

describe("GameStartService", () => {
	let gameStartService: GameStartService;
	let mockUow: jest.Mocked<IUnitOfWork>;
	let mockRoomRepository: jest.Mocked<IRoomRepository>;
	let mockMatchRepository: jest.Mocked<IMatchRepository>;
	let mockGameManager: jest.Mocked<GameManager>;
	let mockGameSettingsRepository: jest.Mocked<IGameSettingsRepository>;

	beforeEach(() => {
		mockUow = {
			begin: jest.fn(),
			commit: jest.fn(),
			rollback: jest.fn(),
		};
		mockRoomRepository = {
			findByRoomId: jest.fn(),
			update: jest.fn(),
			create: jest.fn(),
			findByMatchingId: jest.fn(),
			findDuelRandomRoom: jest.fn(),
			delete: jest.fn(),
		} as any;
		mockMatchRepository = {
			create: jest.fn(),
			update: jest.fn(),
			findById: jest.fn(),
			findByRoomId: jest.fn(),
			paginate: jest.fn(),
			setMatchParticipantReady: jest.fn(),
			getMatchParticipantReadyStates: jest.fn(),
			addParticipant: jest.fn(),
		} as any;
		mockGameManager = {
			startNewGame: jest.fn(),
		} as any;
		mockGameSettingsRepository = {
			findByRoomId: jest.fn().mockResolvedValue({ ball_speed: 10 }),
		} as any;

		gameStartService = new GameStartService(
			mockUow,
			mockRoomRepository,
			mockMatchRepository,
			mockGameManager,
			mockGameSettingsRepository
		);
	});

	it("should create match from room successfully", async () => {
		const roomId = 1;
		const user1 = new User(1, "Player1", "", "", "");
		const user2 = new User(2, "Player2", "", "", "");
		const room = new Room(
			roomId,
			"duel",
			"waiting",
			user1.user_id,
			2,
			false,
			123,
			new Date(),
			null,
			[user1, user2]
		);

		const createdMatch = new Match(1, roomId, "waiting", null, new Date(), new Date(), null, [
			user1.user_id,
			user2.user_id,
		]);

		mockRoomRepository.findByRoomId.mockResolvedValue(room);
		mockMatchRepository.create.mockResolvedValue(createdMatch);
		mockRoomRepository.update.mockResolvedValue(true);

		const result = await gameStartService.createMatchFromRoom(roomId);

		expect(result.isOk()).toBe(true);
		expect(mockMatchRepository.create).toHaveBeenCalledWith(roomId, [
			user1.user_id,
			user2.user_id,
		]);
		expect(mockGameManager.startNewGame).toHaveBeenCalledWith(createdMatch, expect.any(Object));
	});
});
