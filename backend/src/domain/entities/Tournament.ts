import { User } from "./User";
import type { Status } from "./Room";

export class Tournament {
	constructor(
		public readonly tournament_id: number,
		public readonly room_id: number,
		public winner_id: number | null = null,
		public readonly max_participants: number,
		public status: Status = "waiting",
		public readonly created_at: Date,
		public updated_at: Date,
		public finished_at: Date | null = null,
		public participant_ids: number[] = []
	) {}


	public start(): void {
        this.createBracket();
	}

	public finish(winner: User): void {
        if (this.status !== "in_progress") {
            throw new Error("Tournament can only be finished when status is 'in_progress'");
		}
		this.winner_id = winner.user_id;
		this.status = "finished";
		this.finished_at = new Date();
	}

    private createBracket(): void {
        // TODO: トーナメントのブランケットを作成するロジックを実装
    }
}
