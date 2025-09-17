import { RoomService } from "../RoomService";
import { IRoomRepository } from "../../../../domain/repositories/IRoomRepository";
import { IGameSettingsRepository } from "../../../../domain/repositories/IGameSettingsRepository";
import { IMatchRepository } from "../../../../domain/repositories/IMatchRepository";
import { IUnitOfWork } from "../../../IUnitOfWork";
import { WsService } from "../../../ws/WsService";
import { GameManager } from "../GameManager";
import { Room } from "../../../../domain/entities/Room";
import { User } from "../../../../domain/entities/User";
import { Match } from "../../../../domain/entities/Match";
import { ok, err } from "neverthrow";

describe("RoomService", () => {
	let roomService: RoomService;
	let mockUow: jest.Mocked<IUnitOfWork>;
	let mockRoomRepository: jest.Mocked<IRoomRepository>;
	let mockGameSettingsRepository: jest.Mocked<IGameSettingsRepository>;
	let mockMatchRepository: jest.Mocked<IMatchRepository>;
	let mockWsService: jest.Mocked<WsService>;
	let mockGameManager: jest.Mocked<GameManager>;

	beforeEach(() => {
		mockUow = {
			begin: jest.fn(),
			commit: jest.fn(),
			rollback: jest.fn(),
		};
		mockRoomRepository = {
			findByMatchingId: jest.fn(),
			update: jest.fn(),
			findByRoomId: jest.fn(),
			create: jest.fn(),
			findDuelRandomRoom: jest.fn(),
			delete: jest.fn(),
			findActiveRoomByUserId: jest.fn(),
		};
		mockGameSettingsRepository = {
			findByRoomId: jest.fn().mockResolvedValue(null),
			update: jest.fn().mockResolvedValue(true),
			create: jest.fn().mockResolvedValue(true),
		} as any;
		mockMatchRepository = {
			create: jest.fn().mockResolvedValue(
				new Match(
					1, // match_id
					1, // room_id
					"waiting", // status
					null, // winner_id
					new Date(), // created_at
					new Date(), // updated_at
					null, // finished_at
					[1, 2], // participant_ids
					0, // player1_score
					0 // player2_score
				)
			),
			update: jest.fn().mockResolvedValue(true),
			findById: jest.fn(),
			paginate: jest.fn(),
			findByRoomId: jest.fn().mockResolvedValue([]),
			setMatchParticipantReady: jest.fn().mockResolvedValue(true),
			getMatchParticipantReadyStates: jest.fn().mockResolvedValue(new Map()),
			addParticipant: jest.fn().mockResolvedValue(true),
		} as any;
		mockWsService = {
			isUserConnected: jest.fn().mockReturnValue(false),
			sendMessageToUser: jest.fn().mockReturnValue(true), // WebSocket接続が成功することをシミュレート
			addClient: jest.fn(),
			removeClient: jest.fn(),
			findUserConnection: jest.fn(),
			broadcast: jest.fn(),
			sendMessage: jest.fn(),
		} as any;
		mockGameManager = {
			startNewGame: jest.fn(),
		} as any;

		roomService = new RoomService(
			mockUow,
			mockRoomRepository,
			mockGameSettingsRepository,
			mockWsService,
			mockGameManager,
			mockMatchRepository
		);
	});

	describe("setPlayerReady", () => {
		it("should set player ready successfully", async () => {
			const roomId = 1;
			const userId = 1;
			const user = new User(1, "TestUser", "", "", "");
			const room = new Room(
				roomId,
				"duel",
				"waiting",
				userId,
				2,
				false,
				123,
				new Date(),
				null,
				[user]
			);

			mockRoomRepository.findByRoomId.mockResolvedValue(room);

			// Mock match creation/retrieval
			const mockMatch = new Match(
				1,
				roomId,
				"waiting",
				null,
				new Date(),
				new Date(),
				null,
				[1, 2]
			);
			mockMatchRepository.create.mockResolvedValue(mockMatch);
			mockMatchRepository.findByRoomId.mockResolvedValue([]);
			mockMatchRepository.setMatchParticipantReady.mockResolvedValue(true);
			mockMatchRepository.getMatchParticipantReadyStates.mockResolvedValue(
				new Map([[userId, true]])
			);

			const updatedUser = new User(1, "TestUser", "", "", "");
			const updatedRoom = new Room(
				roomId,
				"duel",
				"waiting",
				userId,
				2,
				false,
				123,
				new Date(),
				null,
				[updatedUser]
			);
			mockRoomRepository.findByRoomId
				.mockResolvedValueOnce(room)
				.mockResolvedValueOnce(updatedRoom);

			const result = await roomService.setPlayerReady(roomId, userId);

			expect(result.isOk()).toBe(true);
			expect(mockMatchRepository.setMatchParticipantReady).toHaveBeenCalledWith(
				mockMatch.match_id,
				userId,
				true
			);
		});
	});

	describe("removePlayerFromRoom", () => {
		it("should remove player from room and update room status", async () => {
			const roomId = 1;
			const userId1 = 1;
			const userId2 = 2;
			const user1 = new User(userId1, "Player1", "", "", "");
			const user2 = new User(userId2, "Player2", "", "", "");
			const room = new Room(
				roomId,
				"duel",
				"waiting",
				userId1,
				2,
				false,
				123,
				new Date(),
				null,
				[user1, user2]
			);

			mockRoomRepository.findByRoomId.mockResolvedValue(room);
			mockRoomRepository.update.mockResolvedValue(true);

			await roomService.removePlayerFromRoom(roomId, userId1);

			expect(mockRoomRepository.findByRoomId).toHaveBeenCalledWith(roomId);
			expect(mockRoomRepository.update).toHaveBeenCalled();
			expect(mockWsService.sendMessageToUser).toHaveBeenCalled();
		});

		it("should handle owner leaving and assign new owner", async () => {
			const roomId = 1;
			const ownerId = 1;
			const userId2 = 2;
			const user1 = new User(ownerId, "Owner", "", "", "");
			const user2 = new User(userId2, "Player2", "", "", "");
			const room = new Room(
				roomId,
				"duel",
				"waiting",
				ownerId,
				2,
				false,
				123,
				new Date(),
				null,
				[user1, user2]
			);

			mockRoomRepository.findByRoomId.mockResolvedValue(room);
			mockRoomRepository.update.mockResolvedValue(true);

			await roomService.removePlayerFromRoom(roomId, ownerId);

			expect(room.owner_id).toBe(userId2); // New owner should be user2
			expect(room.participants.length).toBe(1); // Only one player left
			expect(room.participants[0].user_id).toBe(userId2);
		});

		it("should handle empty room when last player leaves", async () => {
			const roomId = 1;
			const userId = 1;
			const user = new User(userId, "Player1", "", "", "");
			const room = new Room(
				roomId,
				"duel",
				"waiting",
				userId,
				1,
				false,
				123,
				new Date(),
				null,
				[user]
			);

			mockRoomRepository.findByRoomId.mockResolvedValue(room);
			mockRoomRepository.update.mockResolvedValue(true);

			await roomService.removePlayerFromRoom(roomId, userId);

			expect(room.owner_id).toBe(null); // No owner in empty room
			expect(room.participants.length).toBe(0); // Room is empty
			// Should not send broadcast when no players left
			expect(mockWsService.sendMessageToUser).not.toHaveBeenCalled();
		});
	});
});
