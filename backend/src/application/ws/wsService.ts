import { WebSocket } from "ws";
import { User } from "../../domain/entities/User";

//Websocketに接続したクライアントを管理するクラス
export class WsService {
	private clients: Set<WebSocket> = new Set();
	private userConnections: Map<User["user_id"], WebSocket> = new Map();

	public addClient(client: WebSocket, userId?: User["user_id"]): void {
		if (userId && this.userConnections.has(userId)) {
			console.log(`Closing existing connection for user ${userId}.`);
			const oldSocket = this.userConnections.get(userId);
			oldSocket?.close(4001, "Newer connection established");
		}
		this.clients.add(client);
		if (userId) {
			this.userConnections.set(userId, client);
		}
		console.log("Client added. Total clients:", this.clients.size);
	}

	public removeClient(client: WebSocket): void {
		this.clients.delete(client);

		// Remove from user connections map
		for (const [userId, ws] of this.userConnections.entries()) {
			if (ws === client) {
				this.userConnections.delete(userId);
				break;
			}
		}
		console.log("Client removed. Total clients:", this.clients.size);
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
			client.send(message);
			return true;
		}
		return false;
	}
}

