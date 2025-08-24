import { Result, ok, err } from "neverthrow";
import { TournamentService } from "../../../domain/services/TournamentService";
import { Match } from "../../../domain/entities/Match";
import { FinishTournament } from "./FinishTournament";
import type { NextMatchResult } from "../../../domain/services/TournamentService";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUnitOfWork } from "../../IUnitOfWork";

/**
 * トーナメントの試合結果を処理する
 * match情報からdbを更新し、次の対戦カードを確認する。
 * 次の対戦相手が準備完了の場合は、新しいMatchエンティティを生成する。
 * 一番最後の試合が終了した場合、finishTournament的なものを呼び出す
 * @param match 更新されたMatchエンティティ
 * @returns 処理結果
 */
export class HandleTournamentMatchResult {
	constructor(
		private readonly matchRepository: IMatchRepository,
		private readonly tournamentService: TournamentService,
		private readonly finishTournament: FinishTournament,
		private readonly uow: IUnitOfWork
	) {}

	public async execute(tournamentId: number, match: Match): Promise<Result<void, Error>> {
		try {
			this.uow.begin();

			await this.matchRepository.update(match);

			const nextMatchResult = await this.tournamentService.findNextMatch(tournamentId, match);
			if (nextMatchResult.isErr()) {
				this.uow.rollback();
				return err(nextMatchResult.error);
			}

			const nextStep: NextMatchResult = nextMatchResult.value;
			switch (nextStep.type) {
				case "WAITING_OPPONENT": {
					// 対戦相手が確定していない場合はスキップ
					break;
				}
				case "MATCH_START": {
					// 対戦相手が確定している場合は新しいMatchを作成
					await this.tournamentService.setupNextMatch(tournamentId, match, nextStep);
					break;
				}
				case "TOURNAMENT_FINISHED": {
					// 別のユースケースの呼び出し
					await this.finishTournament.execute(
						match.room_id,
						tournamentId,
						match.winner_id as number
					);
					break;
				}
				default: {
					// ここには来ない
					console.error("Unexpected next match result:", nextStep);
				}
			}

			this.uow.commit();

			return ok(undefined);
		} catch (error) {
			console.error("Error handling match result:", error);
			this.uow.rollback();
			return err(new Error("Failed to handle match result"));
		}
	}
}
