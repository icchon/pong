import { Result, ok, err } from "neverthrow";
import { TournamentService } from "../../../domain/services/TournamentService";
import { Match } from "../../../domain/entities/Match";
import { FinishTournament } from "./FinishTournament";
import type { NextMatchResult } from "../../../domain/services/TournamentService";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUnitOfWork } from "../../IUnitOfWork";
import { HandleTournamentMatchResultOutput } from "./dto/HandleTournamentMatchResultOutput.dto";
import logger from "../../../infrastructure/logging/logging";
/**
 * トーナメントの試合結果を処理する
 * match情報からdbを更新し、次の対戦カードを確認する。
 * 次の対戦相手が準備完了の場合は、新しいMatchエンティティを生成する。
 * 一番最後の試合が終了した場合、finishTournament的なものを呼び出す
 * @param match 更新されたMatchエンティティ
 * @returns HandleTournamentMatchResultOutputDTO
 */
export class HandleTournamentMatchResult {
	constructor(
		private readonly matchRepository: IMatchRepository,
		private readonly tournamentService: TournamentService,
		private readonly finishTournament: FinishTournament,
		private readonly uow: IUnitOfWork
	) {}

	public async execute(
		tournamentId: number,
		match: Match
	): Promise<Result<HandleTournamentMatchResultOutput, Error>> {
		try {
			this.uow.begin();

			await this.matchRepository.update(match);

			const nextMatchResult = await this.tournamentService.findNextMatch(tournamentId, match);
			if (nextMatchResult.isErr()) {
				this.uow.rollback();
				return err(nextMatchResult.error);
			}

			const nextStep: NextMatchResult = nextMatchResult.value;
			let output: HandleTournamentMatchResultOutput;

			switch (nextStep.type) {
				case "WAITING_OPPONENT": {
					output = { type: "WAITING_OPPONENT" };
					break;
				}
				case "MATCH_START": {
					const newMatchResult = await this.tournamentService.setupNextMatch(
						tournamentId,
						match,
						nextStep
					);
					if (newMatchResult.isErr()) {
						this.uow.rollback();
						return err(newMatchResult.error);
					}
					output = { type: "MATCH_START", nextMatch: newMatchResult.value };
					break;
				}
				case "TOURNAMENT_FINISHED": {
					await this.finishTournament.execute(
						match.room_id,
						tournamentId,
						match.winner_id as number
					);
					output = { type: "TOURNAMENT_FINISHED", winnerId: nextStep.winnerId };
					break;
				}
				default: {
					// ここには来ない
					logger.error("Unexpected next match result:", nextStep);
					this.uow.rollback();
					return err(new Error("Unexpected next match result"));
				}
			}

			this.uow.commit();

			return ok(output);
		} catch (error) {
			logger.error("Error handling match result:", error);
			this.uow.rollback();
			return err(new Error("Failed to handle match result"));
		}
	}
}
