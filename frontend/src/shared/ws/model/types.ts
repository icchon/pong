export interface WebSocketState {
	isConnected: boolean;
	conn: WebSocket | null;
	handlers: Map<string, MessageHandler>;
	connectionStatus: "disconnected" | "connecting" | "connected" | "error";
	error?: string;
	lastCloseCode?: number; // 最後の切断理由コード
	manuallyDisconnected?: boolean; // 手動で切断されたかどうか
}

export type MessageHandler = (payload: unknown) => void;

export interface WebSocketHookOptions {
	protocols?: string | string[];
}

export const emptyWebSocketState: WebSocketState = {
	isConnected: false,
	conn: null,
	handlers: new Map(),
	connectionStatus: "disconnected",
	error: undefined,
	lastCloseCode: undefined,
	manuallyDisconnected: false,
};
