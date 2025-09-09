import { GameManager } from "../services/game/GameManager";
import { RoomService } from "../services/game/RoomService";

interface AuthenticatedWebSocket {
    userId?: number;
    roomId?: number;
}

export class DisconnectionHandler {
    private pendingDisconnections = new Map<string, ReturnType<typeof setTimeout>>();
    private explicitLeaves = new Set<string>(); // 明示的に退出したユーザーを記録
    private navigationLeaves = new Set<string>(); // ナビゲーションによる退出を記録（ホームに戻る等）
    private readonly DISCONNECT_DELAY = 300; // 300msの猶予時間（リロード専用に最適化）

    constructor(
        private gameManager: GameManager,
        private roomService: RoomService
    ) {}

    // 明示的な退出を記録（room.leave メッセージを受信した際に呼ぶ）
    public markExplicitLeave(userId: number, roomId: number, reason?: string): void {
        const key = `${userId}-${roomId}`;
        this.explicitLeaves.add(key);
        
        // ナビゲーション理由（ホームに戻る等）の場合のみ再接続を禁止
        // page_unload（リロード）は再接続を許可
        if (reason === "navigation") {
            this.navigationLeaves.add(key);
            console.log(`[DisconnectionHandler] Marked user ${userId} for navigation-based leave from room ${roomId} (reason: ${reason})`);
        } else if (reason === "page_unload") {
            console.log(`[DisconnectionHandler] Page unload detected for user ${userId}, room ${roomId} - allowing reconnection for reload`);
        }
    }
    
    // ナビゲーション退出をチェック
    public isNavigationLeave(userId: number, roomId: number): boolean {
        const key = `${userId}-${roomId}`;
        const hasFlag = this.navigationLeaves.has(key);
        console.log(`[DisconnectionHandler] isNavigationLeave check: user ${userId}, room ${roomId}, key: ${key}, hasFlag: ${hasFlag}`);
        console.log(`[DisconnectionHandler] Current navigation leaves:`, Array.from(this.navigationLeaves));
        return hasFlag;
    }

    public async handleDisconnection(socket: AuthenticatedWebSocket): Promise<void> {
        const { userId, roomId: roomMatchingId } = socket;
        
        if (!userId || !roomMatchingId) {
            return;
        }

        try {
            // まず duel タイプで検索、見つからない場合は tournament で検索
            let room = await this.roomService.findRoomByMatchingId(roomMatchingId, "duel");
            if (!room) {
                room = await this.roomService.findRoomByMatchingId(roomMatchingId, "tournament");
            }
            
            if (!room) {
                return;
            }

            // 明示的な退出かどうかをチェック
            const explicitLeaveKey = `${userId}-${room.room_id}`;
            if (this.explicitLeaves.has(explicitLeaveKey)) {
                // ナビゲーション退出の場合はログ出力のみ（フラグは残す）
                if (this.navigationLeaves.has(explicitLeaveKey)) {
                    console.log(`[DisconnectionHandler] Navigation leave detected for user ${userId}, room ${room.room_id} - no reconnection allowed`);
                    // ナビゲーションフラグは数秒間保持して再接続を防ぐ
                    setTimeout(() => {
                        this.navigationLeaves.delete(explicitLeaveKey);
                        console.log(`[DisconnectionHandler] Navigation leave flag cleared for user ${userId}, room ${room.room_id}`);
                    }, 5000); // 5秒間保持
                }
                this.explicitLeaves.delete(explicitLeaveKey);
                // 明示的な退出の場合は既にRoomHandlerで処理済みなので何もしない
                return;
            }

            // ルームの状態に応じて処理を分岐（リロードなどの意図しない切断の場合）
            if (room.status === "in_progress") {
                // ゲーム中の場合、遅延切断処理を開始
                this.scheduleDelayedDisconnect(room.room_id, userId);
            } else {
                // 待機中の場合、遅延ありでルームからプレイヤーを削除（リロードの可能性を考慮）
                this.scheduleDelayedRoomRemoval(room.room_id, userId);
            }

        } catch (error) {
            // Error processing disconnection, continue
        }
    }

    private scheduleDelayedDisconnect(roomId: number, userId: number): void {
        const key = `game-${roomId}-${userId}`;
        
        // 既存の遅延処理をクリア
        if (this.pendingDisconnections.has(key)) {
            clearTimeout(this.pendingDisconnections.get(key)!);
        }

        // 新しい遅延処理を設定
        const timeout = setTimeout(() => {
            this.gameManager.handleDisconnect(roomId, userId);
            this.pendingDisconnections.delete(key);
        }, this.DISCONNECT_DELAY);

        this.pendingDisconnections.set(key, timeout);
    }

    private scheduleDelayedRoomRemoval(roomId: number, userId: number): void {
        const key = `room-${roomId}-${userId}`;
        
        // 既存の遅延処理をクリア
        if (this.pendingDisconnections.has(key)) {
            clearTimeout(this.pendingDisconnections.get(key)!);
        }

        // リロード専用の300ms遅延
        const timeout = setTimeout(async () => {
            await this.roomService.removePlayerFromRoom(roomId, userId);
            this.pendingDisconnections.delete(key);
        }, this.DISCONNECT_DELAY);

        this.pendingDisconnections.set(key, timeout);
    }

    // 再接続時に遅延処理をキャンセル
    public cancelPendingDisconnect(userId: number, roomId: number): void {
        const gameKey = `game-${roomId}-${userId}`;
        const roomKey = `room-${roomId}-${userId}`;
        
        if (this.pendingDisconnections.has(gameKey)) {
            clearTimeout(this.pendingDisconnections.get(gameKey)!);
            this.pendingDisconnections.delete(gameKey);
        }
        
        if (this.pendingDisconnections.has(roomKey)) {
            clearTimeout(this.pendingDisconnections.get(roomKey)!);
            this.pendingDisconnections.delete(roomKey);
        }
    }
    
    // ナビゲーション退出フラグをクリアする（一定時間後に自動クリーンアップ）
    public clearNavigationLeave(userId: number, roomId: number): void {
        const key = `${userId}-${roomId}`;
        this.navigationLeaves.delete(key);
        console.log(`[DisconnectionHandler] Cleared navigation leave flag for user ${userId} room ${roomId}`);
    }
}