import { StartTournament } from "../StartTournament";
import { IUnitOfWork } from "../../../IUnitOfWork";
import { ITournamentRepository } from "../../../../domain/repositories/ITournamentRepository";
import { TournamentService } from "../../../../domain/services/TournamentService";
import { Room } from "../../../../domain/entities/Room";
import { Tournament } from "../../../../domain/entities/Tournament";
import { User } from "../../../../domain/entities/User";
import { Match } from "../../../../domain/entities/Match";
import { InvalidTournamentParticipantsError } from "../../../../domain/errors";

// --- Mocks ---
const mockTournamentRepository: jest.Mocked<ITournamentRepository> = {
    create: jest.fn(),
    findById: jest.fn(),
    addTournamentMatch: jest.fn(),
    findTournamentMatchByMatchId: jest.fn(),
    findTournamentMatchByOrder: jest.fn(),
    update: jest.fn(),
};

const mockTournamentService: jest.Mocked<TournamentService> = {
    createInitialMatches: jest.fn(),
} as any; // publicでないメソッドはテストダブルで置き換えるためanyでキャスト

const mockUnitOfWork: jest.Mocked<IUnitOfWork> = {
    begin: jest.fn(),
    commit: jest.fn(),
    rollback: jest.fn(),
};


describe("StartTournamentUseCase", () => {
    let useCase: StartTournament;

    beforeEach(() => {
        jest.clearAllMocks();
        // StartTournament.tsのコンストラクタ定義に合わせて修正
        useCase = new StartTournament(mockTournamentRepository, mockTournamentService, mockUnitOfWork);
    });

    describe("正常系", () => {
        it("トーナメントを正常に開始し、最初の試合を作成すること", async () => {
            // Arrange (準備)
            // 1. テスト用のRoomオブジェクトを作成（4人参加）
            const users = [
                new User(1, 'user1', new Date(), new Date(), 'id1'),
                new User(2, 'user2', new Date(), new Date(), 'id2'),
                new User(3, 'user3', new Date(), new Date(), 'id3'),
                new User(4, 'user4', new Date(), new Date(), 'id4'),
            ];
            const room = { room_id: 1, participants: users } as Room; // テストに必要な最小限のプロパティを持つRoomオブジェクト
            
            // 2. 各モックが返す値を設定
            const tournament = new Tournament(1, room.room_id, null, 4, 'waiting', new Date(), new Date(), null, users.map(u => u.user_id));
            const createdMatches = [new Match(1, room.room_id, 'waiting', null, new Date(), new Date(), null, [1, 2])];

            mockTournamentRepository.create.mockResolvedValue(tournament);
            mockTournamentService.createInitialMatches.mockResolvedValue(createdMatches);

            // Act (実行)
            const result = await useCase.execute(room);

            // Assert (検証)
            expect(mockUnitOfWork.begin).toHaveBeenCalledTimes(1);
            expect(mockTournamentRepository.create).toHaveBeenCalledWith(room.room_id, [1, 2, 3, 4]);
            expect(mockTournamentService.createInitialMatches).toHaveBeenCalledWith(tournament);
            expect(mockTournamentRepository.update).toHaveBeenCalledWith(tournament);
            expect(mockUnitOfWork.commit).toHaveBeenCalledTimes(1);
            expect(mockUnitOfWork.rollback).not.toHaveBeenCalled();
            
            expect(result.isOk()).toBe(true);
            if(result.isOk()) {
                expect(result.value).toBe(tournament);
            }
        });
    });

    describe("異常系", () => {
        it("参加者が少なく試合が作成できない場合、InvalidTournamentParticipantsErrorを返すこと", async () => {
            // Arrange (準備)
            // 1. 参加者が1人だけのRoomオブジェクトを作成
            const users = [new User(1, 'user1', new Date(), new Date(), 'id1')];
            const room = { room_id: 1, participants: users } as Room;
            
            // 2. 各モックが返す値を設定
            const tournament = new Tournament(1, room.room_id, null, 1, 'waiting', new Date(), new Date(), null, users.map(u => u.user_id));
            // ★このテストの 핵심: createInitialMatchesが空配列を返す状況を再現
            mockTournamentRepository.create.mockResolvedValue(tournament);
            mockTournamentService.createInitialMatches.mockResolvedValue([]);

            // Act (実行)
            const result = await useCase.execute(room);

            // Assert (検証)
            expect(mockUnitOfWork.begin).toHaveBeenCalledTimes(1);
            expect(mockTournamentRepository.create).toHaveBeenCalled();
            expect(mockTournamentService.createInitialMatches).toHaveBeenCalled();
            
            // 失敗するので、updateやcommitは呼ばれず、rollbackが呼ばれることを確認
            expect(mockTournamentRepository.update).not.toHaveBeenCalled();
            expect(mockUnitOfWork.commit).not.toHaveBeenCalled();
            expect(mockUnitOfWork.rollback).toHaveBeenCalledTimes(1);

            // 返り値がエラーであり、その型が正しいことを確認
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBeInstanceOf(InvalidTournamentParticipantsError);
            }
        });
    });
});