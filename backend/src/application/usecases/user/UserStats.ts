import { IUnitOfWork } from "../../IUnitOfWork";

export class UserStats {
    constructor(
        private readonly uow: IUnitOfWork,
        private readonly userGameStatsRepository: I
    ) {}
}


// import { Result, ok, err } from "neverthrow";
// import { TournamentService } from "../../../domain/services/TournamentService";
// import { Tournament } from "../../../domain/entities/Tournament";
// import { IUnitOfWork } from "../../IUnitOfWork";

// export class FinishTournament {
//     constructor(
//         private readonly tournamentService: TournamentService,
//         private readonly uow: IUnitOfWork
//     ) {}

//     public async execute(
//         roomId: number,
//         tournamentId: number,
//         winnerId: number
//     ): Promise<Result<Tournament, Error>> {
//         try {
//             this.uow.begin();

//             const result = await this.tournamentService.finishTournament(
//                 roomId,
//                 tournamentId,
//                 winnerId
//             );

//             if (result.isErr()) {
//                 this.uow.rollback();
//                 return err(result.error);
//             }

//             this.uow.commit();
//             const tournament = result.value;
//             return ok(tournament);
//         } catch (error) {
//             console.error("Error finishing tournament:", error);
//             this.uow.rollback();
//             return err(new Error("Failed to finish tournament"));
//         }
//     }
// }
