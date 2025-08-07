import { GameFactory } from "./GameFactory";
import { GameBase } from "./GameBase";
import { User } from "./User";
import { GameSetting } from "../game/GameSetting";

export type GameType = "duel" | "tournament";
export type Status = "waiting" | "in_progress" | "finished";
export type MaxParticipants = 2 | 4 | 8;

/**
 * roomの定義
 * @param room_id - ルームのID。nullの場合は新規作成時
 * @param is_random - ランダムマッチかどうか
 * @param game_type - ゲームの種類
 * @param max_participants - 最大参加者数
 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
 * @throws エラーが発生した場合はErrorをスローします。
 */


export class Room {
    constructor(
        public readonly room_id: number | null,
        public readonly is_random: boolean,
        public readonly game_type: GameType,
        public readonly max_participants: MaxParticipants,
        // 以下のプロパティはデフォルト値を設定
        public game_setting: GameSetting = new GameSetting(0, 5),
        public participants: User[] = [],
        public game: GameBase | null = null,
        public room_matching_id: number = 0,
        public status: Status = "waiting",
        public owner: User | null = null,
    ) {}

    public addParticipant(user: User): void {
        if (this.status !== "waiting") {
            throw new Error("Cannot add participants while the game is in progress or finished");
        }
        if (this.participants.length === 0) {
            this.owner = user; // 最初の参加者をオーナーに設定
        }
        if (this.participants.length < this.max_participants) {
            console.log(`Adding participant: ${user.name} to room: ${this.room_id}`);
            this.participants.push(user);
        } else {
            throw new Error("Room is full, cannot add more participants");
        }
        if (this.participants.length === this.max_participants) {
            this.setupGame(); // 参加者が揃ったらゲームをセットアップ
        }
    }

    public removeParticipant(user: User): void {
        if (this.status !== "waiting") {
            throw new Error("Cannot remove participants while the game is in progress or finished");
        }
        const index = this.participants.indexOf(user);
        if (index !== -1) {
            this.participants.splice(index, 1);
        } else {
            throw new Error("User not found in participants");
        }
    }

    private setupGame(): void {
        if (this.participants.length < this.max_participants) {
            throw new Error("Not enough participants to start the game");
        }
        if (this.game !== null) {
            return;
        }
        this.game = GameFactory.create(
            this.game_type,
            this.participants,
            this.game_setting,
        );
    }

    public startGame(user: User): void {
        if (user.user_id !== this.owner?.user_id) {
            throw new Error("Only the owner can start the game");
        }
        if (this.status !== "waiting") {
            throw new Error("Game can only be started when status is 'waiting'");
        }
        if (this.game === null) {
            throw new Error("Game is not set up yet");
        }
        this.status = "in_progress";
        this.game.start();
    }

    public setMatchingId(id: number): void {
        this.room_matching_id = id;
    }

    public setOwner(user: User): void {
        this.owner = user;
    }
}
