import { Room } from "../entities/Room";

export interface IRoomRepository {
    /**
     * 新規ルームを作成する
     * @param room - 作成するルーム情報
     * @returns 作成されたルーム
     */
    create(room: Room): Room;
    /**
     * ルーム情報を更新する
     * @param room - 更新するルーム情報
     * @returns 更新されたルーム
     */
    update(room: Room): Room;
    /**
     * ルーム情報をMatchingIDで検索する
     * @param MatchingId - 検索するルームのMatchingID
     * @returns ルーム情報
     */
    findByMatchingId(MatchingId: number): Room | null;
    /**
     * ランダムなデュエルルームを検索する
     * @returns ランダムなデュエルルーム
     */
    findDuelRandomRoom(): Promise<Room | null>;
    /**
     * ルーム情報を削除する
     * @param roomId - 削除するルームのID
     */
    delete(roomId: number): void;
}