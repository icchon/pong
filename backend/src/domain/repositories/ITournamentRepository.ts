import { Tournament } from "../entities/Tournament";
import { TournamentMatch } from "../entities/TournamentMatch";

export interface TournamentMatchWithDetails {
	match_id: number;
	room_id: number;
	status: string;
	winner_id: number | null;
	created_at: Date;
	updated_at: Date;
	finished_at: Date | null;
	participant_ids: number[];
	player1_score: number;
	player2_score: number;
	is_finished: boolean;
	round_number: number;
	match_order_in_round: number;
	is_bye: boolean;
	isFinished(): boolean;
}

export interface ITournamentRepository {
	/**
	 * データベースに新しいトーナメントを作成します。
	 * @param roomId - ルームのID
	 * @param participantIds - トーナメントに参加するユーザーのIDリスト
	 * @returns 作成されたトーナメント
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	create(roomId: number, participantIds: number[]): Promise<Tournament>;
	/**
	 * トーナメントエンティティを受け取り、データベースのトーナメント情報を更新します。
	 * statusが"finished"の場合、finished_atプロパティも更新されます。
	 * @param tournament - 更新するトーナメント情報
	 * @returns 更新が成功した場合はtrue、失敗した場合はfalse
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	update(tournament: Tournament): Promise<void>;
	/**
	 * トーナメント情報をIDで検索する
	 * @param tournamentId - 検索するトーナメントのID
	 * @returns トーナメントが見つかった場合はTournamentエンティティ、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findById(roomId: number, tournamentId: number): Promise<Tournament | null>;
	
	/**
	 * ルームIDからトーナメント情報を検索する
	 * @param roomId - 検索するルームのID
	 * @returns トーナメントが見つかった場合はTournamentエンティティ、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findByRoomId(roomId: number): Promise<Tournament | null>;

	/**
	 * 以下はTournamentとMatchの中間テーブルであるTournamentMatchに関するメソッド
	 */

	/**
	 * トーナメントとマッチを関連付ける
	 * @param tournamentMatch - 関連付けるトーナメントマッチ情報
	 * @returns 追加が成功した場合はtrue、失敗した場合はfalse
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	addTournamentMatch(tournamentMatch: TournamentMatch): Promise<void>;
	/**
	 * マッチIDからトーナメントマッチ情報を取得する
	 * @param matchId - マッチのID
	 * @returns トーナメントマッチ情報が見つかった場合はTournamentMatch、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findTournamentMatchByMatchId(matchId: number): Promise<TournamentMatch | null>;
	/**
	 * トーナメントID、ラウンド番号、ラウンド内のマッチ順からマッチ情報を取得する
	 * @param tournamentId - トーナメントのID
	 * @param roundNumber - ラウンド番号
	 * @param matchOrderInRound - ラウンド内のマッチ順
	 * @returns マッチ情報が見つかった場合はTournamentMatch、見つからなかった場合はnull
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	findTournamentMatchByOrder(
		tournamentId: number,
		roundNumber: number,
		matchOrderInRound: number
	): Promise<TournamentMatch | null>;
	
	/**
	 * トーナメントに関連するすべてのマッチを取得する
	 * @param tournamentId - トーナメントのID
	 * @returns トーナメントに関連するマッチの配列
	 * @throws エラーが発生した場合はErrorをスローします。
	 */
	getAllMatchesForTournament(tournamentId: number): Promise<TournamentMatchWithDetails[] | null>;
}
