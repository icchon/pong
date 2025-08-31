// import { WebSocket } from "ws";
import { User } from "../../../domain/entities/User";

type WebSocket = any; // Placeholder for WebSocket type, replace with actual WebSocket type if available

export class ConnectionManager {
	private connectionsMap: Map<User["user_id"], WebSocket | null> = new Map();
	private wsConnectionsMap: Map<WebSocket, { userId: number; roomId: number }> = new Map();

	constructor() {}

	public add(userId: User["user_id"], roomId: number, ws: WebSocket | null): void {
		this.connectionsMap.set(userId, ws);
		if (ws) {
			this.wsConnectionsMap.set(ws, { userId, roomId });
		}
	}

	public remove(userId: User["user_id"]): void {
		const ws = this.connectionsMap.get(userId);
		if (ws) {
			this.wsConnectionsMap.delete(ws);
		}
		this.connectionsMap.delete(userId);
	}

	public findByUserId(userId: User["user_id"]): WebSocket | null {
		return this.connectionsMap.get(userId) || null;
	}

	public findByWs(ws: WebSocket): { userId: number; roomId: number } | null {
		return this.wsConnectionsMap.get(ws) || null;
	}
}
