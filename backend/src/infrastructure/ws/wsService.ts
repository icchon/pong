import { WebSocket } from "ws";

//Websocketに接続したクライアントを管理するクラス
class WsService {
    private clients: Set<WebSocket> = new Set();

    public addClient(client: WebSocket): void {
        this.clients.add(client);
        console.log('Client added. Total clients:', this.clients.size);
    }

    public removeClient(client: WebSocket): void {
        this.clients.delete(client);
        console.log('Client removed. Total clients:', this.clients.size);
    }

    public broadcast(message: string, excludeClient?: WebSocket): void {
        for (const client of this.clients) {
        if (client !== excludeClient && client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
    }

    public sendMessage(client: WebSocket, message: string): void {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

export const wsService = new WsService();
