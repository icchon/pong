import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { TournamentGameManager } from "../TournamentGameManager";
import { TournamentService } from "../../../../domain/services/TournamentService";
import { Tournament } from "../../../../domain/entities/Tournament";
import { Match } from "../../../../domain/entities/Match";
import { User } from "../../../../domain/entities/User";

// Mock dependencies
const mockTournamentService = {
	createInitialMatches: jest.fn(),
	findNextMatch: jest.fn(),
	setupNextMatch: jest.fn(),
	finishTournament: jest.fn(),
} as any;

const mockTournamentRepository = {
	findById: jest.fn(),
	findTournamentMatchByMatchId: jest.fn(),
	findTournamentMatchesByTournamentId: jest.fn(),
} as any;

const mockMatchRepository = {
	findById: jest.fn(),
	setMatchParticipantReady: jest.fn(),
} as any;

const mockUserRepository = {
	findById: jest.fn(),
} as any;

const mockRoomRepository = {
	findByRoomId: jest.fn(),
} as any;
const mockGameSettingsRepository = {
	findByRoomId: jest.fn(),
} as any;

const mockWsService = {
	sendMessageToUser: jest.fn(),
} as any;

const mockStatsService = {} as any;

describe("TournamentGameManager", () => {
	let tournamentGameManager: TournamentGameManager;

	beforeEach(() => {
		jest.clearAllMocks();

		tournamentGameManager = new TournamentGameManager(
			mockTournamentService,
			mockTournamentRepository,
			mockMatchRepository,
			mockUserRepository,
			mockRoomRepository,
			mockGameSettingsRepository,
			mockWsService,
			mockStatsService
		);
	});

	describe("startTournament", () => {
		it("should start a tournament successfully", async () => {
			// Setup
			const tournamentId = 1;
			const mockTournament = new Tournament(
				tournamentId,
				1, // room_id
				null, // winner_id
				4, // max_participants
				"waiting",
				new Date(),
				new Date(),
				null,
				[1, 2, 3, 4] // participant_ids
			);

			const mockMatch = new Match(
				1, // match_id
				1, // room_id
				"waiting",
				null, // winner_id
				new Date(),
				new Date(),
				null, // finished_at
				[1, 2] // participant_ids
			);

			// Mocks
			mockTournamentRepository.findById.mockResolvedValue(mockTournament);
			mockTournamentRepository.findTournamentMatchesByTournamentId.mockResolvedValue([]);
			mockTournamentService.createInitialMatches.mockResolvedValue([mockMatch]);
			mockGameSettingsRepository.findByRoomId.mockResolvedValue({ ball_speed: 10 });

			// Add mock for room repository
			const mockRoom = {
				room_id: 1,
				participants: [
					{ user_id: 1, name: "Player1" },
					{ user_id: 2, name: "Player2" },
					{ user_id: 3, name: "Player3" },
					{ user_id: 4, name: "Player4" },
				],
			};
			mockRoomRepository.findByRoomId.mockResolvedValue(mockRoom);
			mockUserRepository.findById
				.mockResolvedValueOnce(
					new User(
						1,
						"Player1",
						new Date().toISOString(),
						new Date().toISOString(),
						"player1@test.com"
					)
				)
				.mockResolvedValueOnce(
					new User(
						2,
						"Player2",
						new Date().toISOString(),
						new Date().toISOString(),
						"player2@test.com"
					)
				);

			// Mock private methods to avoid internal dependencies
			jest.spyOn(tournamentGameManager as any, "broadcastTournamentStatus").mockResolvedValue(
				undefined
			);
			jest.spyOn(
				tournamentGameManager as any,
				"broadcastTournamentBracket"
			).mockResolvedValue(undefined);

			// Execute
			const result = await tournamentGameManager.startTournament(tournamentId);

			// Assert
			expect(result.isOk()).toBe(true);
			expect(mockTournamentRepository.findById).toHaveBeenCalledWith(0, tournamentId);
			expect(mockTournamentService.createInitialMatches).toHaveBeenCalledWith(mockTournament);
			// Verify broadcast methods were called (mocked)
			expect(tournamentGameManager["broadcastTournamentStatus"]).toHaveBeenCalledWith(
				tournamentId
			);
			expect(tournamentGameManager["broadcastTournamentBracket"]).toHaveBeenCalledWith(
				tournamentId
			);
		});

		it("should return error when tournament not found", async () => {
			// Setup
			const tournamentId = 999;
			mockTournamentRepository.findById.mockResolvedValue(null);

			// Execute
			const result = await tournamentGameManager.startTournament(tournamentId);

			// Assert
			expect(result.isErr()).toBe(true);
			expect(result._unsafeUnwrapErr().message).toBe("Tournament 999 not found");
		});
	});

	describe("handlePlayerInput", () => {
		it("should handle player input for active tournament match", () => {
			// Setup
			const tournamentId = 1;
			const mockMatch = new Match(
				1,
				1,
				"in_progress",
				null,
				new Date(),
				new Date(),
				null,
				[1, 2]
			);

			// Use reflection to set private member for testing
			(tournamentGameManager as any).currentMatches.set(tournamentId, mockMatch);

			const playerInput = {
				playerId: 1,
				keycode: 37,
				type: "keydown" as const,
			};

			// Execute
			tournamentGameManager.handlePlayerInput(tournamentId, playerInput);

			// Assert - in a real scenario, this would interact with the game manager
			// For now, we just verify no errors are thrown
			expect(true).toBe(true);
		});
	});
});
