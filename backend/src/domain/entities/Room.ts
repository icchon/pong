// export type GameType = "duel" | "tournament";
export type Status = "waiting" | "in_progress" | "finished";

/**
 * roomの定義
 * @param room_id - ルームのID。nullの場合は新規作成時
 * @param max_participants - 最大参加者数
 * @param participants - 参加者のIDの配列
 * @param status - ルームのステータス。デフォルトは"waiting"
 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
 * @throws エラーが発生した場合はErrorをスローします。
 */

// toInstance func
// plainToInstance func

export class Room {
	constructor(
        public readonly room_id: number,
        public readonly max_participants: number,
        public status: Status = "waiting",
        public participants: number[] = []
    ) {}

	public addParticipant(userId: number): void {
		if (this.participants.length === this.max_participants) {
            throw new Error("Cannot add more participants, room is full");
        }
        this.participants.push(userId);
        if (this.participants.length === this.max_participants) {
            this.status = "in_progress"; // 参加者が揃ったらステータスを更新
        }
	}

    public removeParticipant(userId: number): void {
        const index = this.participants.indexOf(userId);
        if (index !== -1) {
            this.participants.splice(index, 1);
        } else {
            throw new Error("User not found in participants");
        }
    }
}
