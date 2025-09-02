import { Result, ok, err } from "neverthrow";
import { UserGameStats } from "../../../domain/entities/UserGameStats";
import { UserNotFoundError, GameTypeNotFoundError } from "../../../domain/errors";
import { IRatingHistoryRepository } from "../../../domain/repositories/IRatingHistoryRepository";
import { IUserGameStatsRepository } from "../../../domain/repositories/IUserGameStatsRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IUserStatsResponse, IRatingDataPoint } from "@pong/shared/type/userGameStats"

export class UserStats {
    constructor(
        private readonly userGameStatsRepository: IUserGameStatsRepository,
        private readonly ratingHistoryRepository: IRatingHistoryRepository,
        private readonly userRepository: IUserRepository
    ) {}

    public async execute(userId: number, gameType: string): Promise<Result<IUserStatsResponse, UserNotFoundError | Error>> {
        try {
            // ユーザーの存在確認
            const isExistUser = await this.userRepository.findById(userId);
            if (!isExistUser) {
                return err(new UserNotFoundError(userId));
            }

            if(!gameType) {
                return err(new GameTypeNotFoundError());
            }

            // ゲーム統計情報取得
            const userGameStats: UserGameStats = await this.userGameStatsRepository.findOrCreate(userId, gameType);

            // レーティング履歴取得
            const ratingHistory: IRatingDataPoint[] | null = await this.ratingHistoryRepository.findRatingByUserId(userId, gameType);

            const response: IUserStatsResponse = {
                currentRating: userGameStats.currentRating,
                highestRating: userGameStats.highestRating,
                totalWins: userGameStats.totalWins,
                totalLosses: userGameStats.totalLosses,
                lastPlayedAt: userGameStats.lastPlayedAt,
                ratingHistory: ratingHistory
            }

            return ok(response)
        } catch (error) {
            return err(new Error("Failed to fetch user stats"));
        }
    }
}
