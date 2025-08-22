import { Room } from '../../../domain/entities/Room';
import { Tournament } from '../../../domain/entities/Tournament';
import { User } from '../../../domain/entities/User';
import { IRoomRepository } from '../../../domain/repositories/IRoomRepository';
import { ConnectionManager } from './ConnectionManager';
import { JoinRoom } from '../usecases/user/JoinRoom';
import { IUnitOfWork } from '../../IUnitOfWork';
import { ok, err, Result } from 'neverthrow';

    // constructor(
    //     public readonly tournament_id: number,
    //     public readonly room_id: number,
    //     public winner_id: number | null = null,
    //     public readonly max_participants: number,
    //     public status: Status = "waiting",
    //     public readonly created_at: Date,
    //     public updated_at: Date,
    //     public finished_at: Date | null = null,
    //     public participant_ids: number[] = []
    // ) {}

export class TournamentService {
    constructor(
        private roomRepository: IRoomRepository,
        private connectionManager: ConnectionManager
    ) {}

    /**

   2. ユースケース実行 (Application Layer)
       * コントローラーは、DIコンテナなどから注入された
         StartTournamentUseCase を呼び出します。
       * StartTournamentUseCase の execute(tournamentId)
         メソッドが以下の処理を実行します。
           1. トランザクション開始:
              データベースの整合性を保つために、Unit of
              Workなどを通じてトランザクションを開始します。
           2. エンティティ取得: ITournamentRepository を使って、IDから
              Tournament エンティティを読み込みます。
           3. 事前条件の検証:
               * トーナメントが存在するか？
               * トーナメントの状態が「開始前」であるか？
               * トーナメントを開始する権限が実行ユーザーにあるか？
               * 開催に必要な最低人数が集まっているか？
               * 条件を満たさなければ、ドメインエラー（例:
                 NotEnoughParticipantsError）を返します。
           4. ドメインロジックの呼び出し:
               * Tournament エンティティのメソッドを呼び出して、1回戦の
                 対戦組み合わせ（Matchのリスト）を生成させます。
               * tournament.start() のように、トーナメント自身の状態を「
                 進行中」に変更させます。
           5. 永続化:
               * 変更された Tournament エンティティと、新しく生成された
                 Match エンティティのリストを、それぞれのリポジトリ
                 (ITournamentRepository, IMatchRepository)
                 に渡してデータベースに保存します。
           6. トランザクションのコミット: すべての処理が成功したら、トラ
              ンザクションをコミットします。
           7. (任意)ドメインイベントの発行: TournamentStarted のようなイ
              ベントを発行します。これを別のサービス（通知サービスなど）
              が購読し、参加者全員にWebSocketで「トーナメントが開始され
              ました」と通知を送る、といった副作用を実行できます。

   3. レスポンス返却 (Presentation Layer)
       * コントローラーはユースケースの実行結果（成功またはドメインエラ
         ー）を受け取ります。
       * 成功した場合は 200 OK
         と生成されたマッチの情報を、エラーの場合は 400 Bad Request
         などの適切なHTTPステータスとエラーメッセージをクライアントに返
         します。
     */

    /**
     * トーナメントを開始する
     * 前提として、createTournamentFromRoom等のメソッドが呼ばれ、トーナメントのインスタンスが存在すること
     */

    /**
     * start()
     * この段階ですでに参加者はroomに参加している前提
     * トーナメントはdb(Tournaments)に新規作成されたのちに、インスタンス化される。
     * これらの関数が呼ばれるのは確実にtournamentのインスタンスが存在し、テーブルにカラムが存在することを意味する
     *
     * Tournament エンティティの作成
        * 参加者の確定とシャッフル tournament: shuffle
        * ブラケット構造の計算 tournament: createBracket
     * tournament_match レコードの生成（ブラケットの構築
     * 1回戦の Match 作成と紐付け
     * トランザクションのコミット
     * 試合開始の通知
     */
    public async startTournament(user: User, tournament: Tournament): Promise<Result<Room | null>> {
        console.log(`Starting tournament for tournamentId: ${tournament.tournament_id}`);

        if (tournament.start() === false) {
            return err(new Error("Failed to start tournament"));
        }
        const shuffledParticipantIds: number[] = tournament.shuffleParticipants();

        const bracket = tournament.createBracket();
        return null;
    }

    /**
     * 試合結果の受信
     * Match の更新
     * 次の対戦枠の特定
     * 対戦相手の確認と次戦のマッチ生成
     */
    public async handleMatchResult(matchId: string): Promise<void> {
        // マッチ開始時の処理
    }

    /**
     * 優勝者の決定
     * Tournament の更新
     * 結果の通知
     */
    public async finishTournament(tournamentId: string): Promise<void> {
        return;
        // トーナメント終了時の処理
    }

}