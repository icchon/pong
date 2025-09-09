import { plainToInstance } from "class-transformer";
import { User } from "./User";
import type { Status } from "./Room";

/**
 * Matchの定義
 * @param match_id - マッチのID。nullの場合は新規作成時
 * @param room_id - マッチが属するルームのID
 * @param status - マッチのステータス。デフォルトは"waiting"
 * @param winner_id - 勝者のユーザーID。nullの場合はまだ決まっていない
 * @param created_at - マッチの作成日時
 * @param updated_at - マッチの更新日時
 * @param finished_at - マッチの終了日時。nullの場合はまだ終了していない
 * @param participant_ids - 参加者のIDの配列
 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
 * @throws エラーが発生した場合はErrorをスローします。
 */

export class Match {
	constructor(
		public readonly match_id: number,
		public readonly room_id: number,
		public status: Status = "waiting",
		public winner_id: number | null = null,
		public readonly created_at: Date,
		public updated_at: Date,
		public finished_at: Date | null = null,
		public participant_ids: number[] = [],
		// 追加　将来的に、match_participantsに移行する可能性がある
		public player1_score: number = 0,
		public player2_score: number = 0,
		public is_finished: boolean = false
	) {}

	static toInstance<T, U>(match: T, participant_ids: U[]): Match | null {
		if (!match) return null;
		const matchInstance: Match = plainToInstance(Match, match);
		matchInstance.participant_ids = participant_ids as number[];
		return matchInstance;
	}

	public start(): void {
		if (this.status !== "waiting") {
			throw new Error("Match can only be started when status is 'waiting'");
		}
		this.status = "in_progress";
		this.updated_at = new Date();
	}

	public finish(winner: User): void {
		if (this.status !== "in_progress") {
			throw new Error("Match can only be finished when status is 'in_progress'");
		}
		this.winner_id = winner.user_id;
		this.status = "finished";
		this.updated_at = new Date();
		this.finished_at = new Date();
	}

	public updateScore(player1_score: number, player2_score: number): void {
		if (this.status !== "in_progress") {
			throw new Error("Cannot update score when match is not in progress");
		}
		this.player1_score = player1_score;
		this.player2_score = player2_score;
		this.updated_at = new Date();
	}

	public isFinished(): boolean {
		return this.status === "finished";
	}

	public endMatch(winnerId: number, winnerScore: number, loserScore: number): void {
		if (this.status !== "waiting" && this.status !== "in_progress") {
			throw new Error("Match can only be ended when status is 'waiting' or 'in_progress'");
		}
		
		this.winner_id = winnerId;
		this.status = "finished";
		this.updated_at = new Date();
		this.finished_at = new Date();
		
		// スコアを設定（勝者が最初のプレイヤーかどうかで判定）
		if (winnerId === this.participant_ids[0]) {
			this.player1_score = winnerScore;
			this.player2_score = loserScore;
		} else {
			this.player1_score = loserScore;
			this.player2_score = winnerScore;
		}
		
		this.is_finished = true;
	}
}
