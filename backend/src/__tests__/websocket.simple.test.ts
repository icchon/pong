import { WsService } from '../application/ws/wsService';
import { WebSocket } from 'ws';

describe('WebSocket Service Integration Tests', () => {
    let wsService: WsService;
    let mockWebSocket1: jest.Mocked<WebSocket>;
    let mockWebSocket2: jest.Mocked<WebSocket>;

    beforeEach(() => {
        wsService = new WsService();
        mockWebSocket1 = {
            close: jest.fn(),
            readyState: WebSocket.OPEN,
            send: jest.fn(),
        } as any;
        mockWebSocket2 = {
            close: jest.fn(),
            readyState: WebSocket.OPEN,
            send: jest.fn(),
        } as any;
    });

    it('should handle real WebSocket connection lifecycle', () => {
        const userId1 = 1;
        const userId2 = 2;
        
        // 最初の接続
        wsService.addClient(mockWebSocket1, userId1);
        expect(wsService.isUserConnected(userId1)).toBe(true);
        expect(wsService.findUserConnection(userId1)).toBe(mockWebSocket1);
        
        // 2番目のユーザー接続
        wsService.addClient(mockWebSocket2, userId2);
        expect(wsService.isUserConnected(userId2)).toBe(true);
        expect(wsService.findUserConnection(userId2)).toBe(mockWebSocket2);
        
        // メッセージ送信テスト
        const message = JSON.stringify({ type: 'test', data: 'hello' });
        const sent1 = wsService.sendMessageToUser(userId1, message);
        const sent2 = wsService.sendMessageToUser(userId2, message);
        
        expect(sent1).toBe(true);
        expect(sent2).toBe(true);
        expect(mockWebSocket1.send).toHaveBeenCalledWith(message);
        expect(mockWebSocket2.send).toHaveBeenCalledWith(message);
    });
    
    it('should handle WebSocket connection replacement correctly', () => {
        const userId = 1;
        const newMockWebSocket = {
            close: jest.fn(),
            readyState: WebSocket.OPEN,
            send: jest.fn(),
        } as any;
        
        // 最初の接続
        wsService.addClient(mockWebSocket1, userId);
        expect(wsService.findUserConnection(userId)).toBe(mockWebSocket1);
        
        // 同じユーザーの新しい接続（古い接続は閉じられるべき）
        wsService.addClient(newMockWebSocket, userId);
        
        // 古い接続が閉じられ、新しい接続が使われることを確認
        expect(mockWebSocket1.close).toHaveBeenCalledWith(4001, "Newer connection established");
        expect(wsService.findUserConnection(userId)).toBe(newMockWebSocket);
    });
    
    it('should broadcast messages to multiple clients', () => {
        const userId1 = 1;
        const userId2 = 2;
        const message = JSON.stringify({ type: 'broadcast', data: 'hello everyone' });
        
        // 複数クライアント接続
        wsService.addClient(mockWebSocket1, userId1);
        wsService.addClient(mockWebSocket2, userId2);
        
        // ブロードキャスト送信
        wsService.broadcast(message);
        
        // 両方のクライアントにメッセージが送信されることを確認
        expect(mockWebSocket1.send).toHaveBeenCalledWith(message);
        expect(mockWebSocket2.send).toHaveBeenCalledWith(message);
    });
    
    it('should handle client disconnection properly', () => {
        const userId1 = 1;
        const userId2 = 2;
        
        // 複数クライアント接続
        wsService.addClient(mockWebSocket1, userId1);
        wsService.addClient(mockWebSocket2, userId2);
        
        expect(wsService.isUserConnected(userId1)).toBe(true);
        expect(wsService.isUserConnected(userId2)).toBe(true);
        
        // 1つのクライアントを切断
        wsService.removeClient(mockWebSocket1);
        
        // 切断されたクライアントは接続なし、他は接続中
        expect(wsService.isUserConnected(userId1)).toBe(false);
        expect(wsService.isUserConnected(userId2)).toBe(true);
        expect(wsService.findUserConnection(userId1)).toBe(null);
        expect(wsService.findUserConnection(userId2)).toBe(mockWebSocket2);
    });
    
    it('should handle message sending to disconnected user gracefully', () => {
        const userId = 999; // 存在しないユーザー
        const message = JSON.stringify({ type: 'test', data: 'hello' });
        
        // 存在しないユーザーにメッセージ送信
        const sent = wsService.sendMessageToUser(userId, message);
        
        // 送信が失敗することを確認
        expect(sent).toBe(false);
    });
    
    it('should simulate real game flow with WebSocket messages', () => {
        const player1Id = 1;
        const player2Id = 2;
        
        // プレイヤー接続シミュレーション
        wsService.addClient(mockWebSocket1, player1Id);
        wsService.addClient(mockWebSocket2, player2Id);
        
        // ルーム参加メッセージ
        const joinMessage = JSON.stringify({
            type: 'room.join',
            data: { roomId: '12345' }
        });
        
        wsService.sendMessageToUser(player1Id, joinMessage);
        wsService.sendMessageToUser(player2Id, joinMessage);
        
        expect(mockWebSocket1.send).toHaveBeenCalledWith(joinMessage);
        expect(mockWebSocket2.send).toHaveBeenCalledWith(joinMessage);
        
        // ルーム状態ブロードキャスト
        const statusMessage = JSON.stringify({
            type: 'room.status',
            data: {
                players: [
                    { id: '1', name: 'Player1', ready: false },
                    { id: '2', name: 'Player2', ready: false }
                ]
            }
        });
        
        wsService.broadcast(statusMessage);
        
        expect(mockWebSocket1.send).toHaveBeenCalledWith(statusMessage);
        expect(mockWebSocket2.send).toHaveBeenCalledWith(statusMessage);
        
        // 準備完了メッセージ
        const readyMessage = JSON.stringify({
            type: 'game.ready',
            data: {}
        });
        
        wsService.sendMessageToUser(player1Id, readyMessage);
        wsService.sendMessageToUser(player2Id, readyMessage);
        
        expect(mockWebSocket1.send).toHaveBeenCalledWith(readyMessage);
        expect(mockWebSocket2.send).toHaveBeenCalledWith(readyMessage);
        
        console.log('OK Simulated complete game flow with WebSocket messages');
    });
});