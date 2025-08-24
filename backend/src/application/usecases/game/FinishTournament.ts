import { Result, ok, err } from "neverthrow";
import { TournamentService } from "../../../domain/services/TournamentService";
import { IUnitOfWork } from "../../IUnitOfWork";

export class FinishTournament {
	constructor(
		private readonly tournamentService: TournamentService,
		private readonly uow: IUnitOfWork
	) {}

	public async execute(
		roomId: number,
		tournamentId: number,
		winnerId: number
	): Promise<Result<void, Error>> {
		try {
			this.uow.begin();

			const result = await this.tournamentService.finishTournament(
				roomId,
				tournamentId,
				winnerId
			);

			if (result.isErr()) {
				this.uow.rollback();
				return err(result.error);
			}

			this.uow.commit();
			return ok(undefined);
		} catch (error) {
			console.error("Error finishing tournament:", error);
			this.uow.rollback();
			return err(new Error("Failed to finish tournament"));
		}
	}
}
