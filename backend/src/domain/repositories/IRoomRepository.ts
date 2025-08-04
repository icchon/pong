import { Room } from "../entities/Room";

export interface IRoomRepository {
    /**
     * ユーザーを新規作成する
     * @param user - 作成するユーザー情報
     * @returns 作成されたユーザー
     */
    create(room: Room): Room;
    /**
       * ルーム情報を更新する
       * @param room - 更新するルーム情報
       * @returns 更新されたルーム
       */
    update(room: Room): Room;
    /**
     * ルーム情報をIDで検索する
     * @param roomId - 検索するルームのID
     * @returns ルーム情報
     */
    findById(roomId: number): Room | null;
}