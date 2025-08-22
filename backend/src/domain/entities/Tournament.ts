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


	public start(): boolean {
        if (this.status !== "waiting" || this.participant_ids.length < 2) {
            return false;
        }
        this.status = "in_progress";
        this.updated_at = new Date();
        return true;
    }

	public finish(winner: User): boolean {
        if (this.status !== "in_progress") {
            return false;
		}
		this.winner_id = winner.user_id;
		this.status = "finished";
		this.finished_at = new Date();
		return true;
	}

    public createBracket(): void {

        // TODO: トーナメントのブランケットを作成するロジックを実装
    }

    public shuffleParticipants(): number[] {
        return this.participant_ids.sort(() => Math.random() - 0.5);
    }
}
