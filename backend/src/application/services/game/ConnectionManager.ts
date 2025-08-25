// import { WebSocket } from "ws";
import { User } from "../../../domain/entities/User";

type WebSocket = any; // Placeholder for WebSocket type, replace with actual WebSocket type if available

export class ConnectionManager {
	private connectionsMap: Map<User["user_id"], WebSocket | null> = new Map();

	constructor() {}

	public add(userId: User["user_id"], ws: WebSocket | null): void {
		this.connectionsMap.set(userId, ws);
	}

	public remove(userId: User["user_id"]): void {
		this.connectionsMap.delete(userId);
	}

	public find(userId: User["user_id"]): WebSocket | null {
		return this.connectionsMap.get(userId) || null;
		// return this.connectionsMap.has(userId);
		// this.connectionsMap.get(userId) : null;
	}
}
