import { TournamentService, NextMatchResult } from "../TournamentService";
import { ITournamentRepository } from "../../repositories/ITournamentRepository";
import { IMatchRepository } from "../../repositories/IMatchRepository";
import { IUserRepository } from "../../repositories/IUserRepository";
import { Tournament } from "../../entities/Tournament";
import { Match } from "../../entities/Match";
import { MatchNotFoundError, UserNotFoundError, TournamentNotFoundError } from "../../errors";
import { User } from "../../entities/User";

const mockTournamentRepository: jest.Mocked<ITournamentRepository> = {
	create: jest.fn(),
	update: jest.fn(),
	findById: jest.fn(),
	addTournamentMatch: jest.fn(),
	findTournamentMatchByMatchId: jest.fn(),
	findTournamentMatchByOrder: jest.fn(),
	findTournamentMatchesByTournamentId: jest.fn(),
};

const mockMatchRepository: jest.Mocked<IMatchRepository> = {
	create: jest.fn(),
	findById: jest.fn(),
	findByRoomId: jest.fn(),
	update: jest.fn(),
	paginate: jest.fn(),
	setMatchParticipantReady: jest.fn(),
	getMatchParticipantReadyStates: jest.fn(),
	addParticipant: jest.fn(),
};

const mockUserRepository: jest.Mocked<IUserRepository> = {
	create: jest.fn(),
	update: jest.fn(),
	findById: jest.fn(),
	findByIdentifier: jest.fn(),
	delete: jest.fn(),
};

describe("TournamentService", () => {
	let tournamentService: TournamentService;

	beforeEach(() => {
		jest.clearAllMocks();
		tournamentService = new TournamentService(
			mockTournamentRepository,
			mockMatchRepository,
			mockUserRepository
		);
	});

	describe("createInitialMatches", () => {
		describe("正常系", () => {
			it("参加者が8人の場合、4試合が作成されること", async () => {
				const participant_ids = [1, 2, 3, 4, 5, 6, 7, 8];
				const tournament = new Tournament(
					1,
					1,
					null,
					8,
					"waiting",
					new Date(),
					new Date(),
					null,
					participant_ids
				);

				mockMatchRepository.create.mockImplementation(async (room_id, players) => {
					const participant_ids = players.filter(
						(id): id is number => id !== null
					) as number[];
					return new Match(
						Math.random(),
						room_id,
						"waiting",
						null,
						new Date(),
						new Date(),
						null,
						participant_ids
					);
				});

				const createdMatches = await tournamentService.createInitialMatches(tournament);

				expect(tournament.status).toBe("in_progress");
				expect(createdMatches).toHaveLength(4);
				expect(mockMatchRepository.create).toHaveBeenCalledTimes(4);
				expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledTimes(4);
			});

			it("参加者が4人の場合、2試合が作成されること", async () => {
				const participant_ids = [1, 2, 3, 4];
				const tournament = new Tournament(
					1,
					1,
					null,
					4,
					"waiting",
					new Date(),
					new Date(),
					null,
					participant_ids
				);

				mockMatchRepository.create.mockImplementation(async (room_id, players) => {
					const participant_ids = players.filter(
						(id): id is number => id !== null
					) as number[];
					return new Match(
						Math.random(),
						room_id,
						"waiting",
						null,
						new Date(),
						new Date(),
						null,
						participant_ids
					);
				});

				const createdMatches = await tournamentService.createInitialMatches(tournament);

				expect(tournament.status).toBe("in_progress");
				expect(createdMatches).toHaveLength(2);
				expect(mockMatchRepository.create).toHaveBeenCalledTimes(2);
				expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledTimes(2);
			});
		});
		describe("異常系", () => {
			it("参加者が1人の場合、試合が作成されないこと", async () => {
				const participant_ids = [1];
				const tournament = new Tournament(
					1,
					1,
					null,
					1,
					"waiting",
					new Date(),
					new Date(),
					null,
					participant_ids
				);

				mockMatchRepository.create.mockImplementation(async (room_id, players) => {
					const participant_ids = players.filter(
						(id): id is number => id !== null
					) as number[];
					return new Match(
						Math.random(),
						room_id,
						"waiting",
						null,
						new Date(),
						new Date(),
						null,
						participant_ids
					);
				});

				const createdMatches = await tournamentService.createInitialMatches(tournament);

				expect(tournament.status).toBe("waiting");
				expect(createdMatches).toHaveLength(0);
				expect(mockMatchRepository.create).toHaveBeenCalledTimes(0);
				expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledTimes(0);
			});

			it("参加者が7人の場合、試合が作成されないこと", async () => {
				const participant_ids = [1, 2, 3, 4, 5, 6, 7];
				const tournament = new Tournament(
					1,
					1,
					null,
					7,
					"waiting",
					new Date(),
					new Date(),
					null,
					participant_ids
				);

				mockMatchRepository.create.mockImplementation(async (room_id, players) => {
					const participant_ids = players.filter(
						(id): id is number => id !== null
					) as number[];
					return new Match(
						Math.random(),
						room_id,
						"waiting",
						null,
						new Date(),
						new Date(),
						null,
						participant_ids
					);
				});

				const createdMatches = await tournamentService.createInitialMatches(tournament);

				expect(tournament.status).toBe("waiting");
				expect(createdMatches).toHaveLength(0);
				expect(mockMatchRepository.create).toHaveBeenCalledTimes(0);
				expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledTimes(0);
			});

			it("参加者が9人の場合、試合が作成されないこと", async () => {
				const participant_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9];
				const tournament = new Tournament(
					1,
					1,
					null,
					9,
					"waiting",
					new Date(),
					new Date(),
					null,
					participant_ids
				);

				mockMatchRepository.create.mockImplementation(async (room_id, players) => {
					const participant_ids = players.filter(
						(id): id is number => id !== null
					) as number[];
					return new Match(
						Math.random(),
						room_id,
						"waiting",
						null,
						new Date(),
						new Date(),
						null,
						participant_ids
					);
				});

				const createdMatches = await tournamentService.createInitialMatches(tournament);

				expect(tournament.status).toBe("waiting");
				expect(createdMatches).toHaveLength(0);
				expect(mockMatchRepository.create).toHaveBeenCalledTimes(0);
				expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledTimes(0);
			});
		});
	});

	describe("findNextMatch", () => {
		describe("正常系", () => {
			it("次の試合が正しく取れる1", async () => {
				const tournamentId = 1;
				const roomId = 1;
				const finishedMatch = new Match(
					1,
					roomId,
					"finished",
					1,
					new Date(),
					new Date(),
					new Date(),
					[1, 2]
				);

				const currentMatchInfo = {
					match_id: 1,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 1,
					is_bye: false,
				};
				const siblingMatchInfo = {
					match_id: 2,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 2,
					is_bye: false,
				};
				const siblingMatchFinished = new Match(
					2,
					roomId,
					"finished",
					3,
					new Date(),
					new Date(),
					new Date(),
					[3, 4]
				);

				mockTournamentRepository.findTournamentMatchByMatchId.mockResolvedValue(
					currentMatchInfo
				);
				mockTournamentRepository.findTournamentMatchByOrder.mockResolvedValue(
					siblingMatchInfo
				);
				mockMatchRepository.findById.mockResolvedValue(siblingMatchFinished);

				const result = await tournamentService.findNextMatch(tournamentId, finishedMatch);

				expect(result.isOk()).toBe(true);
				if (result.isOk()) {
					const nextStep = result.value;
					expect(nextStep.type).toBe("MATCH_START");
					if (nextStep.type === "MATCH_START") {
						expect(nextStep.opponentId).toBe(3);
						expect(nextStep.roundNumber).toBe(2);
						expect(nextStep.matchOrderInRound).toBe(1);
					}
				}
			});

			it("次の試合が正しく取れる2", async () => {
				const tournamentId = 1;
				const roomId = 1;
				const finishedMatch = new Match(
					1,
					roomId,
					"finished",
					1,
					new Date(),
					new Date(),
					new Date(),
					[111, 222]
				);

				const currentMatchInfo = {
					match_id: 1,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 1,
					is_bye: false,
				};
				const siblingMatchInfo = {
					match_id: 2,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 2,
					is_bye: false,
				};
				const siblingMatchFinished = new Match(
					2,
					roomId,
					"finished",
					444,
					new Date(),
					new Date(),
					new Date(),
					[333, 444]
				);

				mockTournamentRepository.findTournamentMatchByMatchId.mockResolvedValue(
					currentMatchInfo
				);
				mockTournamentRepository.findTournamentMatchByOrder.mockResolvedValue(
					siblingMatchInfo
				);
				mockMatchRepository.findById.mockResolvedValue(siblingMatchFinished);

				const result = await tournamentService.findNextMatch(tournamentId, finishedMatch);

				expect(result.isOk()).toBe(true);
				if (result.isOk()) {
					const nextStep = result.value;
					expect(nextStep.type).toBe("MATCH_START");
					if (nextStep.type === "MATCH_START") {
						expect(nextStep.opponentId).toBe(444);
						expect(nextStep.roundNumber).toBe(2);
						expect(nextStep.matchOrderInRound).toBe(1);
					}
				}
			});
		});

		describe("異常系", () => {
			it("ペアの試合が終わっていない場合", async () => {
				const tournamentId = 1;
				const roomId = 1;
				const finishedMatch = new Match(
					1,
					roomId,
					"finished",
					1,
					new Date(),
					new Date(),
					new Date(),
					[1, 2]
				);

				const currentMatchInfo = {
					match_id: 1,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 1,
					is_bye: false,
				};
				const siblingMatchInfo = {
					match_id: 2,
					tournament_id: tournamentId,
					round_number: 1,
					match_order_in_round: 2,
					is_bye: false,
				};
				const siblingMatchFinished = new Match(
					2,
					roomId,
					"in_progress",
					null,
					new Date(),
					new Date(),
					new Date(),
					[3, 4]
				);

				mockTournamentRepository.findTournamentMatchByMatchId.mockResolvedValue(
					currentMatchInfo
				);
				mockTournamentRepository.findTournamentMatchByOrder.mockResolvedValue(
					siblingMatchInfo
				);
				mockMatchRepository.findById.mockResolvedValue(siblingMatchFinished);

				const result = await tournamentService.findNextMatch(tournamentId, finishedMatch);

				expect(result.isOk()).toBe(true);
				if (result.isOk()) {
					const nextStep = result.value;
					expect(nextStep.type).toBe("WAITING_OPPONENT");
				}
			});

			it("存在しない試合IDが渡された場合、MatchNotFoundErrorを返すこと", async () => {
				const tournamentId = 1;
				const finishedMatch = new Match(
					999,
					1,
					"finished",
					1,
					new Date(),
					new Date(),
					new Date(),
					[1, 2]
				);
				mockTournamentRepository.findTournamentMatchByMatchId.mockResolvedValue(null);

				const result = await tournamentService.findNextMatch(tournamentId, finishedMatch);

				expect(result.isErr()).toBe(true);
				if (result.isErr()) {
					expect(result.error).toBeInstanceOf(MatchNotFoundError);
				}
			});

			it("決勝戦にも関わらず勝者がいない場合、UserNotFoundErrorを返すこと", async () => {
				const tournamentId = 1;
				const roomId = 1;
				const finalMatchWithNoWinner = new Match(
					3,
					roomId,
					"finished",
					null,
					new Date(),
					new Date(),
					new Date(),
					[1, 3]
				);
				const finalMatchInfo = {
					match_id: 3,
					tournament_id: tournamentId,
					round_number: 2,
					match_order_in_round: 1,
					is_bye: false,
				};
				const tournament = new Tournament(
					tournamentId,
					roomId,
					null,
					4,
					"in_progress",
					new Date(),
					new Date(),
					null,
					[1, 2, 3, 4]
				);

				mockTournamentRepository.findTournamentMatchByMatchId.mockResolvedValue(
					finalMatchInfo
				);
				mockTournamentRepository.findTournamentMatchByOrder.mockResolvedValue(null);
				mockTournamentRepository.findById.mockResolvedValue(tournament);

				const result = await tournamentService.findNextMatch(
					tournamentId,
					finalMatchWithNoWinner
				);

				expect(result.isErr()).toBe(true);
				if (result.isErr()) {
					expect(result.error).toBeInstanceOf(UserNotFoundError);
				}
			});
		});
	});

	describe("setupNextMatch", () => {
		it("渡された情報に基づいて、次の試合を正しく作成し、トーナメントに追加すること", async () => {
			const tournamentId = 1;
			const roomId = 1;
			const previousMatch = new Match(
				1,
				roomId,
				"finished",
				1,
				new Date(),
				new Date(),
				new Date(),
				[1, 2]
			);
			const nextStep: Extract<NextMatchResult, { type: "MATCH_START" }> = {
				type: "MATCH_START",
				opponentId: 3,
				roundNumber: 2,
				matchOrderInRound: 1,
			};
			const newMatch = new Match(
				10,
				roomId,
				"waiting",
				null,
				new Date(),
				new Date(),
				null,
				[1, 3]
			);
			mockMatchRepository.create.mockResolvedValue(newMatch);

			const result = await tournamentService.setupNextMatch(
				tournamentId,
				previousMatch,
				nextStep
			);

			expect(mockMatchRepository.create).toHaveBeenCalledWith(roomId, [1, 3]);

			expect(mockTournamentRepository.addTournamentMatch).toHaveBeenCalledWith({
				match_id: newMatch.match_id,
				tournament_id: tournamentId,
				round_number: nextStep.roundNumber,
				match_order_in_round: nextStep.matchOrderInRound,
				is_bye: false,
			});

			expect(result.isOk()).toBe(true);
			expect(result._unsafeUnwrap()).toEqual(newMatch);
		});
	});

	describe("finishTournament", () => {
		describe("正常系", () => {
			it("トーナメントを正しく終了状態にし、更新されたトーナメントを返すこと", async () => {
				const tournamentId = 1;
				const roomId = 1;
				const winnerId = 1;
				const tournament = new Tournament(
					tournamentId,
					roomId,
					null,
					4,
					"in_progress",
					new Date(),
					new Date(),
					null,
					[1, 2, 3, 4]
				);
				const winner: User = {
					user_id: winnerId,
					name: "test-user",
					created_at: new Date().toISOString(),
					updated_at: new Date().toISOString(),
					identifier: "test-identifier",
				};

				const finishSpy = jest.spyOn(tournament, "finish");

				mockTournamentRepository.findById.mockResolvedValue(tournament);
				mockUserRepository.findById.mockResolvedValue(winner);

				const result = await tournamentService.finishTournament(
					roomId,
					tournamentId,
					winnerId
				);

				expect(finishSpy).toHaveBeenCalledWith(winner);
				expect(mockTournamentRepository.update).toHaveBeenCalledWith(tournament);
				expect(result.isOk()).toBe(true);
				expect(result._unsafeUnwrap()).toBe(tournament);
				expect(tournament.status).toBe("finished");
				expect(tournament.winner_id).toBe(winnerId);
			});
		});

		describe("異常系", () => {
			it("トーナメントが見つからない場合、TournamentNotFoundErrorを返すこと", async () => {
				mockTournamentRepository.findById.mockResolvedValue(null);

				const result = await tournamentService.finishTournament(1, 1, 1);

				expect(result.isErr()).toBe(true);
				if (result.isErr()) {
					expect(result.error).toBeInstanceOf(TournamentNotFoundError);
				}
			});

			it("優勝者ユーザーが見つからない場合、UserNotFoundErrorを返すこと", async () => {
				const tournament = new Tournament(
					1,
					1,
					null,
					4,
					"in_progress",
					new Date(),
					new Date(),
					null,
					[1, 2, 3, 4]
				);
				mockTournamentRepository.findById.mockResolvedValue(tournament);
				mockUserRepository.findById.mockResolvedValue(null);

				const result = await tournamentService.finishTournament(1, 1, 1);

				expect(result.isErr()).toBe(true);
				if (result.isErr()) {
					expect(result.error).toBeInstanceOf(UserNotFoundError);
				}
			});
		});
	});
});
