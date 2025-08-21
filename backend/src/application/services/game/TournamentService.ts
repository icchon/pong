import { Room } from '../../domain/entities/Room';
import { User } from '../../domain/entities/User';
import { IRoomRepository } from '../../domain/repositories/IRoomRepository';
import { ConnectionManager } from './ConnectionManager';
import { JoinRoom } from '../usecases/user/JoinRoom';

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
     * start()
     * Tournament エンティティの作成　シャッフルと、ブラケット計算はtournamentエンティティのメソッドで行うのが良い
        * 参加者の確定とシャッフル　
        * ブラケット構造の計算　
     * tournament_match レコードの生成（ブラケットの構築
     * 1回戦の Match 作成と紐付け
     * トランザクションのコミット
     * 試合開始の通知
     */
    public async startTournament(user: User, tournamentId: number): Promise<Room | null> {
        console.log(`Starting tournament for tournamentId: ${tournamentId}`);

        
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