import { Result, ok, err } from "neverthrow";
import { TournamentService } from "../../../domain/services/TournamentService";
import { Tournament } from "../../../domain/entities/Tournament";
import { Room } from "../../../domain/entities/Room";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { IUnitOfWork } from "../../IUnitOfWork";
import { InvalidTournamentParticipantsError } from "../../../domain/errors";
import logger from "../../../infrastructure/logging/logging";

/**
 * トーナメント開始
 * 部屋情報を受け取り、トーナメントを作成。
 * 対戦カードを作成し、1回戦目のMatchエンティティを生成。
 * @param room トーナメントを開始する部屋
 * @returns トーナメント情報
 */
export class StartTournament {
	constructor(
		private readonly tournamentRepository: ITournamentRepository,
		private readonly tournamentService: TournamentService,
		private readonly uow: IUnitOfWork
	) {}

	public async execute(
		room: Room
	): Promise<Result<Tournament, InvalidTournamentParticipantsError | Error>> {
		try {
			this.uow.begin();

			const tournament = await this.tournamentRepository.create(
				room.room_id,
				room.participants.map((user) => user.user_id)
			);

			const createdMatches = await this.tournamentService.createInitialMatches(tournament);
			if (createdMatches.length === 0) {
				this.uow.rollback();
				return err(new InvalidTournamentParticipantsError(room.participants.length));
			}

			await this.tournamentRepository.update(tournament);

			this.uow.commit();

			return ok(tournament);
		} catch (error) {
			logger.error("Error starting tournament:", error);
			this.uow.rollback();
			if (error instanceof Error) {
				return err(error);
			}
			return err(new Error("An unknown error occurred during tournament start."));
		}
	}
}
