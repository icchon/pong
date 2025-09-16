import { plainToInstance } from "class-transformer";
import { Result, ok, err } from "neverthrow";
import { RoomFullError } from "../errors";
import { User } from "./User";

export type Status = "waiting" | "in_progress" | "finished";

export interface RoomParticipant {
	user_id: number;
	name: string;
	is_ready: boolean;
}

/**
 * roomの定義
 * @param room_id - ルームのID。nullの場合は新規作成時
 * @param game_type - ゲームの種類。例: "duel", "tournament"
 * @param status - ルームのステータス。デフォルトは"waiting"
 * @param owner_id - ルームのオーナーのユーザーID。nullの場合はオーナーがいない
 * @param max_participants - 最大参加者数
 * @param is_random - ランダムマッチングかどうか
 * @param room_matching_id - マッチングID。ランダムマッチングの場合はnull
 * @param created_at - ルームの作成日時
 * @param finished_at - ルームの終了日時。nullの場合はまだ終了していない
 * @param participants - 参加者のIDの配列
 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
 * @throws エラーが発生した場合はErrorをスローします。
 */

export class Room {
	constructor(
		public readonly room_id: number,
		public readonly game_type: string,
		public status: Status = "waiting",
		public owner_id: number | null = null,
		public readonly max_participants: number,
		public readonly is_random: boolean = false,
		public readonly room_matching_id: number,
		public readonly created_at: Date,
		public finished_at: Date | null = null,
		// 参加者のIDの配列
		// public users: User[] = [],
		public participants: User[] = []
	) {}

	static toInstance<T, U>(room: T, participants: U[]): Room | null {
		if (!room) return null;
		const roomInstance: Room = plainToInstance(Room, room);
		roomInstance.participants = User.toInstances(participants);
		return roomInstance;
	}

	public addParticipant(user: User): Result<null, RoomFullError> {
		if (this.participants.length === this.max_participants) {
			return err(new RoomFullError("Cannot add participant, room is full"));
		}
		this.participants.push(user);
		return ok(null);
	}

	public removeParticipant(user: User): void {
		const index = this.participants.indexOf(user);
		if (index !== -1) {
			this.participants.splice(index, 1);
		} else {
			throw new Error("User not found in participants");
		}
	}

	public gameStart(): void {
		if (this.isFull() && this.status === "waiting") {
			this.status = "in_progress"; // 参加者が揃ったらステータスを更新
		} else {
			throw new Error("Cannot start game, room is not full or already in progress");
		}
	}

	public isFull(): boolean {
		return this.participants.length >= this.max_participants;
	}
}
