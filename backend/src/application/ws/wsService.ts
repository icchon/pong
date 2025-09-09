import { WebSocket } from "ws";
import { User } from "../../domain/entities/User";

//Websocketに接続したクライアントを管理するクラス
export class WsService {
	private clients: Set<WebSocket> = new Set();
	private userConnections: Map<User["user_id"], WebSocket> = new Map();

	public addClient(client: WebSocket, userId?: User["user_id"]): void {
		// まず既存の接続をクリーンアップ
		if (userId && this.userConnections.has(userId)) {
			const oldSocket = this.userConnections.get(userId);
			if (oldSocket && oldSocket !== client) {
				// 古い接続を削除
				this.userConnections.delete(userId);
				this.clients.delete(oldSocket);
				
				// 古い接続が開いている場合のみ閉じる
				if (oldSocket.readyState === WebSocket.OPEN) {
					oldSocket.close(4001, "Newer connection established");
				}
			}
		}
		
		// 新しい接続を追加
		this.clients.add(client);
		if (userId) {
			this.userConnections.set(userId, client);
		}
	}

	public removeClient(client: WebSocket): void {
		this.clients.delete(client);

		// ユーザー接続マップから削除
		for (const [userId, ws] of this.userConnections.entries()) {
			if (ws === client) {
				this.userConnections.delete(userId);
				break;
			}
		}
	}

	public findUserConnection(userId: User["user_id"]): WebSocket | null {
		return this.userConnections.get(userId) || null;
	}

	public isUserConnected(userId: User["user_id"]): boolean {
		const client = this.userConnections.get(userId);
		return client ? client.readyState === WebSocket.OPEN : false;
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

	public sendMessageToUser(userId: User["user_id"], message: string): boolean {
		const client = this.userConnections.get(userId);
		if (client && client.readyState === WebSocket.OPEN) {
			try {
				client.send(message);
				return true;
			} catch (error) {
				// 送信に失敗した場合は接続を削除
				this.removeClient(client);
				return false;
			}
		}
		
		// 接続がない、または閉じている場合は掃除
		if (client && client.readyState !== WebSocket.OPEN) {
			this.removeClient(client);
		}
		
		return false;
	}
}

