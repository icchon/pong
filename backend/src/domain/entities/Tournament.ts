import { plainToInstance } from "class-transformer";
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

	public static toInstance<T, U>(tournament: T, participants: U[]): Tournament | null {
		if (!tournament) return null;
		const tournamentInstance: Tournament = plainToInstance(Tournament, tournament);
		tournamentInstance.participant_ids = participants.map((p: any) => p.user_id);
		return tournamentInstance;
	}

	public start(): [number, number | null][] {
		if (
			this.status !== "waiting" ||
			(this.participant_ids.length !== 4 && this.participant_ids.length !== 8)
		) {
			return [];
		}
		this.status = "in_progress";
		this.updated_at = new Date();
		return this.createBracket();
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

	private createBracket(): [number, number | null][] {
		const shuffledParticipantIds: number[] = this.shuffleParticipants();
		const matchups: [number, number | null][] = [];

		for (let i = 0; i < shuffledParticipantIds.length; i += 2) {
			const player1 = shuffledParticipantIds[i];
			const player2 = shuffledParticipantIds[i + 1] ?? null;
			matchups.push([player1, player2]);
		}

		return matchups;
	}

	private shuffleParticipants(): number[] {
		return this.participant_ids.sort(() => Math.random() - 0.5);
	}
}
