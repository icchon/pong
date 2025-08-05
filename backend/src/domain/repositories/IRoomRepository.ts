import { Room } from "../entities/Room";

export interface IRoomRepository {
    /**
     * Roomエンティティを受け取り、データベースに新しいルームを作成します。
     * 作成されたルームは、room_idが設定された状態で返されます。
     * @param room - 作成するルーム情報
     * @returns 作成されたルーム
     * @throws エラーが発生した場合はErrorをスローします。
     */
    create(room: Room): Promise<Room>;
    /**
     * Roomエンティティを受け取り、データベースのルーム情報を更新します。
     * statusが"finished"の場合、finished_atプロパティも更新されます。
     * @param room - 更新するルーム情報
     * @returns 更新が成功した場合はtrue、失敗した場合はfalse
     * @throws エラーが発生した場合はErrorをスローします。
     */
    update(room: Room): Promise<boolean>;
    /**
     * ルーム情報をMatchingIDとgameTypeで検索する
     * @param matchingId - 検索するルームのMatchingID
     * @param gameType - 検索するルームのゲームタイプ
     * @returns ルームが見つかった場合はtrue、見つからなかった場合はfalse
     * @throws エラーが発生した場合はErrorをスローします。
     */
    findByMatchingId(matchingId: number, gameType: string): Promise<{ roomId: number } | null>;
    /**
     * ランダムなデュエルルームを検索する
     * @returns ランダムなデュエルルーム
     */
    findDuelRandomRoom(): Promise<{ roomId: number } | null>;
    /**
     * ルーム情報を削除する
     * @param roomId - 削除するルームのID
     */
    delete(roomId: number): Promise<boolean>;
}