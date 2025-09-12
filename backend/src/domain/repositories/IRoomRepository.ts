import { Room } from "../entities/Room";

export interface IRoomRepository {
	/**
	 * Roomエンティティを受け取り、データベースに新しいルームを作成します。
	 * 作成されたルームは、room_idが設定された状態で返されます。
	 * @param gameType - ゲームの種類（例: "duel", "tournament"）
	 * @param maxParticipants - ルームの最大参加者数
	 * @param isRandom - ランダムマッチかどうか
	 * @returns 作成されたルームのID
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	create(
		gameType: string,
		maxParticipants: number,
		isRandom: boolean,
		ownerId?: number
	): Promise<Room>;
	/**
	 * Roomエンティティを受け取り、データベースのルーム情報を更新します。
	 * statusが"finished"の場合、finished_atプロパティも更新されます。
	 * @param room - 更新するルーム情報
	 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	update(room: Room): Promise<boolean>;
	/**
	 * ルームIDを指定して、ルーム情報を検索します。
	 * @param roomId - 検索するルームのID
	 * @returns ルーム情報が見つかった場合はRoomオブジェクト、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findByRoomId(roomId: number): Promise<Room | null>;
	/**
	 * マッチングIDを指定して、ルーム情報を検索します。
	 * @param matchingId - 検索するマッチングID
	 * @returns ルーム情報が見つかった場合はRoomオブジェクト、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findByMatchingId(matchingId: number, gameType: string): Promise<Room | null>;
	/**
	 * ランダムなデュエルルームを検索する
	 * @returns ランダムなデュエルルームのID
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findDuelRandomRoom(): Promise<Room | null>;
	/**
	 * ルーム情報を削除する
	 * @param roomId - 削除するルームのID
	 * @returns 削除が成功した場合はtrue、失敗した場合はfalse
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	delete(roomId: number): Promise<boolean>;
	/**
	 * ルームの参加者の準備状態を更新します。
	 * @param roomId - ルームのID
	 * @param userId - ユーザーのID
	 * @param isReady - 準備状態
	 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	updateParticipantReadyStatus(
		roomId: number,
		userId: number,
		isReady: boolean
	): Promise<boolean>;
	/**
	 * ユーザーが参加しているアクティブなルームを検索します。
	 * @param userId - ユーザーのID
	 * @returns アクティブなルーム（waiting または in_progress）、見つからない場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findActiveRoomByUserId(userId: number): Promise<Room | null>;
}
