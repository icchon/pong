import { plainToInstance } from "class-transformer";
import { User } from "./User";
import type { Status } from "./Room";
import logger from "../../infrastructure/logging/logging";

// トーナメント設定定数
const TOURNAMENT_CONFIG = {
	VALID_PARTICIPANT_COUNTS: [4],
};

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

		// Map database field 'participants' to entity field 'max_participants'
		const tournamentData = tournament as any;
		if (tournamentData.participants !== undefined) {
			(tournamentInstance as any).max_participants = tournamentData.participants;
		}

		// Handle both User objects and plain number arrays
		if (participants.length > 0) {
			const firstParticipant = participants[0] as any;
			if (typeof firstParticipant === "number") {
				// participants is already a number array (from SqliteTournamentRepository.findById)
				tournamentInstance.participant_ids = participants as number[];
			} else {
				// participants is User object array
				tournamentInstance.participant_ids = participants.map((p: any) => p.user_id);
			}
		} else {
			tournamentInstance.participant_ids = [];
		}

		return tournamentInstance;
	}

	public start(): [number, number | null][] {
		logger.info(
			`Starting tournament ${this.tournament_id} - status: ${this.status}, participants: ${this.participant_ids.length}/${this.max_participants}`
		);

		if (this.status !== "waiting") {
			logger.warn(`Cannot start tournament - status is not 'waiting': ${this.status}`);
			return [];
		}

		// 設定された参加者数に達しているかチェック
		if (this.participant_ids.length !== this.max_participants) {
			logger.warn(
				`Cannot start tournament - participant count mismatch: ${this.participant_ids.length} !== ${this.max_participants}`
			);
			return [];
		}

		// 有効なトーナメント形式かチェック（2の累乗）
		if (!TOURNAMENT_CONFIG.VALID_PARTICIPANT_COUNTS.includes(this.max_participants)) {
			logger.warn(
				`Cannot start tournament - invalid participant count: ${this.max_participants}. Valid counts: ${TOURNAMENT_CONFIG.VALID_PARTICIPANT_COUNTS.join(", ")}`
			);
			return [];
		}

		logger.info(`All checks passed, creating bracket for tournament ${this.tournament_id}`);
		this.status = "in_progress";
		this.updated_at = new Date();
		return this.createBracket();
	}

	public finish(winner: User): boolean {
		logger.info(
			`Tournament finish called with winner: ${winner.name} (${winner.user_id}), current status: ${this.status}`
		);
		if (this.status !== "in_progress") {
			logger.warn(
				`Tournament finish failed - status is '${this.status}', expected 'in_progress'`
			);
			return false;
		}
		logger.info(
			`Setting tournament ${this.tournament_id} winner_id to ${winner.user_id} and status to 'finished'`
		);
		this.winner_id = winner.user_id;
		this.status = "finished";
		this.finished_at = new Date();
		logger.info(
			`Tournament ${this.tournament_id} finished successfully with winner ${winner.user_id}`
		);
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
