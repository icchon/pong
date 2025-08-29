export interface WebSocketState {
    isConnected: boolean;
    conn: WebSocket | null;
    handlers: Map<string, MessageHandler>;
    connectionStatus: "disconnected" | "connecting" | "connected" | "error";
    error?: string;
}

export type MessageHandler = (payload: any) => void;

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
};