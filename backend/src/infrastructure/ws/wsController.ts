import { WebSocket, RawData } from "ws";

//websocketイベントハンドリングクラス
class WsController {
    public onConnection(socket: WebSocket, sendMessage: (socket: WebSocket, message: string) => void): void {
    sendMessage(
        socket,
        JSON.stringify({ type: 'welcome', payload: { message: 'Welcome! You are now connected to WebSocket server.' } }),
    );
    }
    //TODO: 本実装する際はdomain/( game, ws )/ IGameNotifier的なインタフェース作成
    public onMessage(socket: WebSocket, message: RawData, sendMessage: (socket: WebSocket, message: string) => void): void {
        const messageString = message.toString();
        console.log(`Received message: ${messageString}`);
    }
    
    public onClose(socket: WebSocket): void {
        console.log('Client disconnected');
    }

    public onError(socket: WebSocket, error: Error): void {
        console.error('WebSocket error:', error);
    }
}

export const wsController = new WsController();