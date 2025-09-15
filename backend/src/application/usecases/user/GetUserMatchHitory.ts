import { Result, ok, err } from "neverthrow";
import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IMatchHistoryResponse, IMatch } from "@pong/shared/types/userMatchHistory";

import {
	UserNotFoundError,
	GameTypeNotFoundError,
	InvalidPaginationError,
} from "../../../domain/errors";
import logger from "../../../infrastructure/logging/logging";

export class UserMatchHistory {
	constructor(
		private readonly matchRepository: IMatchRepository,
		private readonly userRepository: IUserRepository
	) {}

	public async execute(
		userId: number,
		gameType: string,
		page: number,
		limit: number
	): Promise<
		Result<
			IMatchHistoryResponse,
			UserNotFoundError | GameTypeNotFoundError | InvalidPaginationError | Error
		>
	> {
		try {
			// ユーザーの存在確認
			const user = await this.userRepository.findById(userId);
			if (!user) {
				return err(new UserNotFoundError(userId));
			}

			const validateResult = this.validateArguments(page, limit, gameType);
			if (validateResult.isErr()) {
				return err(validateResult.error);
			}

			// マッチ履歴のページネーション付き取得
			const paginatedResult = await this.matchRepository.paginate(
				userId,
				gameType,
				page,
				limit
			);

			if (!paginatedResult || paginatedResult.matches.length === 0) {
				const response: IMatchHistoryResponse = {
					matches: [],
					pagination: {
						currentPage: page,
						totalPages: 0,
						totalMatches: 0,
						hasNextPage: false,
					},
				};
				return ok(response);
			}

			// マッチ履歴が存在する場合
			const { matches, totalMatches } = paginatedResult;

			// マッチ情報の変換
			const matchPromises = matches.map((match) => this.transformMatch(match, user));

			// 変換結果のnullフィルタリング
			const matchResults = (await Promise.all(matchPromises)).filter(
				(result: IMatch | null): result is IMatch => result !== null
			);

			// レスポンス生成
			const totalPages = Math.ceil(totalMatches / limit);
			const response: IMatchHistoryResponse = {
				matches: matchResults,
				pagination: {
					currentPage: page,
					totalPages: totalPages,
					totalMatches: totalMatches,
					hasNextPage: page < totalPages,
				},
			};

			return ok(response);
		} catch (error) {
			logger.error(error);
			return err(new Error("Failed to fetch user match history"));
		}
	}

	// マッチ情報の変換=>IMatch
	private async transformMatch(match: Match, user: User): Promise<IMatch | null> {
		const opponentId = match.participant_ids.find((id) => id !== user.user_id);
		if (!opponentId) {
			return null;
		}

		const opponent = await this.userRepository.findById(opponentId);
		if (!opponent) {
			return null;
		}

		const userIndex = match.participant_ids.indexOf(user.user_id);

		const userScore = userIndex === 0 ? match.player1_score : match.player2_score;
		const opponentScore = userIndex === 0 ? match.player2_score : match.player1_score;
		const userRating =
			userIndex === 0 ? match.player1_rating_after : match.player2_rating_after;
		const opponentRating =
			userIndex === 0 ? match.player2_rating_after : match.player1_rating_after;

		return {
			matchId: String(match.match_id),
			me: {
				userId: String(user.user_id),
				displayName: user.name,
				rating: userRating ?? 0,
			},
			opponent: {
				userId: String(opponent.user_id),
				displayName: opponent.name,
				rating: opponentRating ?? 0,
			},
			result: match.winner_id === user.user_id ? "win" : "lose",
			score: `${userScore ?? 0} - ${opponentScore ?? 0}`,
			playedAt: match.finished_at
				? match.finished_at instanceof Date
					? match.finished_at.toISOString()
					: new Date(match.finished_at).toISOString()
				: new Date(0).toISOString(),
		};
	}

	// 引数チェック
	private validateArguments(
		page: number,
		limit: number,
		gameType: string
	): Result<void, GameTypeNotFoundError | InvalidPaginationError> {
		if (page <= 0 || limit <= 0) {
			return err(new InvalidPaginationError());
		}
		if (!gameType) {
			return err(new GameTypeNotFoundError());
		}
		return ok(undefined);
	}
}
