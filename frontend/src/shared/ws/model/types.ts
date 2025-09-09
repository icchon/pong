export interface WebSocketState {
	isConnected: boolean;
	conn: WebSocket | null;
	handlers: Map<string, MessageHandler>;
	connectionStatus: "disconnected" | "connecting" | "connected" | "error";
	error?: string;
	lastCloseCode?: number; // 最後の切断理由コード
	reconnectAttempts?: number; // 再接続試行回数
}

export type MessageHandler = (payload: unknown) => void;

export interface WebSocketHookOptions {
	autoConnect?: boolean;
	reconnect?: boolean;
	reconnectInterval?: number;
}

export const emptyWebSocketState: WebSocketState = {
	isConnected: false,
	conn: null,
	handlers: new Map(),
	connectionStatus: "disconnected",
	error: undefined,
	lastCloseCode: undefined,
	reconnectAttempts: 0,
};
