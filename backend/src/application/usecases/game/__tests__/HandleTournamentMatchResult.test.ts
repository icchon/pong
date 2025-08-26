import { HandleTournamentMatchResult } from "../HandleTournamentMatchResult";
import { IUnitOfWork } from "../../../IUnitOfWork";
import { IMatchRepository } from "../../../../domain/repositories/IMatchRepository";
import { TournamentService, NextMatchResult } from "../../../../domain/services/TournamentService";
import { FinishTournament } from "../FinishTournament";
import { Match } from "../../../../domain/entities/Match";
import { ok, err } from "neverthrow";
import { Tournament } from "../../../../domain/entities/Tournament";

// --- Mocks ---
const mockMatchRepository: jest.Mocked<IMatchRepository> = {
    update: jest.fn<Promise<boolean>, [Match]>(),
    create: jest.fn(),
    findById: jest.fn(),
};

const mockTournamentService: jest.Mocked<TournamentService> = {
    findNextMatch: jest.fn(),
    setupNextMatch: jest.fn(),
} as any;

const mockFinishTournamentUseCase: jest.Mocked<FinishTournament> = {
    execute: jest.fn(),
} as any;

const mockUnitOfWork: jest.Mocked<IUnitOfWork> = {
    begin: jest.fn(),
    commit: jest.fn(),
    rollback: jest.fn(),
};


describe("HandleTournamentMatchResultUseCase", () => {
    let useCase: HandleTournamentMatchResult;
    const tournamentId = 1;
    // Matchのコンストラクタに合わせて修正
    const match = new Match(1, 1, 'finished', 1, new Date(), new Date(), new Date(), [1, 2]);

    beforeEach(() => {
        jest.clearAllMocks();
        useCase = new HandleTournamentMatchResult(
            mockMatchRepository,
            mockTournamentService,
            mockFinishTournamentUseCase,
            mockUnitOfWork
        );
        // 非同期関数のモックの戻り値を設定
        mockMatchRepository.update.mockResolvedValue(true);
    });

    describe("正常系", () => {
        it("次の試合が開始される場合、setupNextMatchが呼ばれ、MATCH_STARTが出力されること", async () => {
            const nextMatchResult: NextMatchResult = { type: "MATCH_START", opponentId: 3, roundNumber: 2, matchOrderInRound: 1 };
            // Matchのコンストラクタに合わせて修正
            const newMatch = new Match(2, 1, 'waiting', null, new Date(), new Date(), null, [1, 3]);
            mockTournamentService.findNextMatch.mockResolvedValue(ok(nextMatchResult));
            mockTournamentService.setupNextMatch.mockResolvedValue(ok(newMatch));

            // Act
            const result = await useCase.execute(tournamentId, match);

            // Assert
            expect(mockUnitOfWork.begin).toHaveBeenCalled();
            expect(mockMatchRepository.update).toHaveBeenCalledWith(match);
            expect(mockTournamentService.findNextMatch).toHaveBeenCalledWith(tournamentId, match);
            expect(mockTournamentService.setupNextMatch).toHaveBeenCalledWith(tournamentId, match, nextMatchResult);
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toEqual({ type: "MATCH_START", nextMatch: newMatch });
            }
            expect(mockUnitOfWork.commit).toHaveBeenCalled();
            expect(mockUnitOfWork.rollback).not.toHaveBeenCalled();
        });

        it("トーナメントが終了する場合、finishTournamentが呼ばれ、TOURNAMENT_FINISHEDが出力される", async () => {
            // Arrange
            const winnerId = 1;
            const nextMatchResult: NextMatchResult = { type: "TOURNAMENT_FINISHED", winnerId };
            mockTournamentService.findNextMatch.mockResolvedValue(ok(nextMatchResult));
            const tournament = new Tournament(1, 1, 1, 8, "finished", new Date(), new Date(), new Date(), [1, 2, 3, 4, 5, 6, 7, 8]);
            mockFinishTournamentUseCase.execute.mockResolvedValue(ok(tournament));

            // Act
            const result = await useCase.execute(tournamentId, match);

            // Assert
            expect(mockUnitOfWork.begin).toHaveBeenCalled();
            expect(mockMatchRepository.update).toHaveBeenCalledWith(match);
            expect(mockTournamentService.findNextMatch).toHaveBeenCalledWith(tournamentId, match);
            expect(mockFinishTournamentUseCase.execute).toHaveBeenCalledWith(match.room_id, tournamentId, match.winner_id);
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toEqual({ type: "TOURNAMENT_FINISHED", winnerId });
            }
            expect(mockUnitOfWork.commit).toHaveBeenCalled();
            expect(mockUnitOfWork.rollback).not.toHaveBeenCalled();
        });

        it("対戦相手を待つ場合、WAITING_OPPONENTが出力されること", async () => {
            // Arrange
            const nextMatchResult: NextMatchResult = { type: "WAITING_OPPONENT" };
            mockTournamentService.findNextMatch.mockResolvedValue(ok(nextMatchResult));

            // Act
            const result = await useCase.execute(tournamentId, match);

            // Assert
            expect(mockUnitOfWork.begin).toHaveBeenCalled();
            expect(mockMatchRepository.update).toHaveBeenCalledWith(match);
            expect(mockTournamentService.findNextMatch).toHaveBeenCalledWith(tournamentId, match);
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toEqual({ type: "WAITING_OPPONENT" });
            }
            expect(mockUnitOfWork.commit).toHaveBeenCalled();
            expect(mockUnitOfWork.rollback).not.toHaveBeenCalled();
        });
    });

    describe("異常系", () => {
        it("findNextMatchがエラーを返した場合、rollbackが呼ばれエラーが返されること", async () => {
            // Arrange
            const error = new Error("Find next match error");
            mockTournamentService.findNextMatch.mockResolvedValue(err(error));

            // Act
            const result = await useCase.execute(tournamentId, match);

            // Assert
            expect(mockUnitOfWork.begin).toHaveBeenCalled();
            expect(mockMatchRepository.update).toHaveBeenCalledWith(match);
            expect(mockTournamentService.findNextMatch).toHaveBeenCalledWith(tournamentId, match);
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(error);
            }
            expect(mockUnitOfWork.rollback).toHaveBeenCalled();
            expect(mockUnitOfWork.commit).not.toHaveBeenCalled();
        });

        it("setupNextMatchがエラーを返した場合、rollbackが呼ばれエラーが返されること", async () => {
            // Arrange
            const nextMatchResult: NextMatchResult = { type: "MATCH_START", opponentId: 3, roundNumber: 2, matchOrderInRound: 1 };
            const error = new Error("Setup next match error");
            mockTournamentService.findNextMatch.mockResolvedValue(ok(nextMatchResult));
            mockTournamentService.setupNextMatch.mockResolvedValue(err(error));

            // Act
            const result = await useCase.execute(tournamentId, match);

            // Assert
            expect(mockUnitOfWork.begin).toHaveBeenCalled();
            expect(mockMatchRepository.update).toHaveBeenCalledWith(match);
            expect(mockTournamentService.findNextMatch).toHaveBeenCalledWith(tournamentId, match);
            expect(mockTournamentService.setupNextMatch).toHaveBeenCalledWith(tournamentId, match, nextMatchResult);
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(error);
            }
            expect(mockUnitOfWork.rollback).toHaveBeenCalled();
            expect(mockUnitOfWork.commit).not.toHaveBeenCalled();
        });
    });
});