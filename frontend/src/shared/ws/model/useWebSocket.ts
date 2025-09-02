import { useEffect, useCallback } from "react";
import { useWebSocketStore } from "./store";
import type { MessageHandler, WebSocketHookOptions, WebSocketState } from "./types";
import type { ClientMessage, ServerMessage, ErrorData } from "../../../../../shared/types/events";

// websocketハンドラー関数
const registerHandler = (
	type: string,
	handler: MessageHandler,
	handlers: Map<string, MessageHandler>
): void => {
	handlers.set(type, handler);
};

const registerGeneralHandlers = (
	conn: WebSocket,
	setState: (state: Partial<WebSocketState>) => void
) => {
	conn.onopen = () => {
		console.log("WebSocket connection established");
		setState({
			isConnected: true,
			connectionStatus: "connected",
			error: undefined,
		});
	};

	conn.onclose = (evt) => {
		console.log(`WebSocket connection closed, code: ${evt.code}`);
		setState({
			isConnected: false,
			conn: null,
			connectionStatus: "disconnected",
		});

		if (evt.code === 4001) {
			console.log("User can only log in a single tab");
		}
	};

	conn.onerror = (e) => {
		const errorMessage = e instanceof ErrorEvent ? e.message : "WebSocket error occurred";
		console.error(`WebSocket error: ${errorMessage}`);
		setState({
			connectionStatus: "error",
			error: errorMessage,
		});
	};
};

const registerMessageHandler = (conn: WebSocket, handlers: Map<string, MessageHandler>) => {
	const handleMessage = async (evt: MessageEvent) => {
		try {
			const message: ServerMessage = JSON.parse(evt.data);
			const { type, data } = message;

			if (!type) {
				console.error("Message type is missing", message);
				return;
			}

			console.log(`Message received over WebSocket: ${type}`, data);

			if (type === "error") {
				const errorData = data as ErrorData;
				console.error(`WebSocket error: ${errorData.code} - ${errorData.message}`);
				return;
			}

			// Handle built-in message types
			if (type === "welcome") {
				console.log("WebSocket welcome message received");
				return;
			}

			const handler = handlers.get(type);
			console.log(`Looking for handler for ${type}, found: ${!!handler}, total handlers: ${handlers.size}, registered types: [${Array.from(handlers.keys()).join(', ')}]`);
			if (!handler) {
				console.error(`Unhandled message type: ${type}`);
				return;
			}

			handler(data);
		} catch (error) {
			console.error("Failed to parse WebSocket message:", evt.data, error);
		}
	};

	conn.onmessage = handleMessage;
};

// Websocketの接続
const establishConnection = (
	url: string,
	setState: (state: Partial<WebSocketState>) => void,
	handlers: Map<string, MessageHandler>
): WebSocket | null => {
	setState({ connectionStatus: "connecting" });

	try {
		const conn = new WebSocket(url);
		registerGeneralHandlers(conn, setState);
		registerMessageHandler(conn, handlers);
		setState({ conn });
		return conn;
	} catch (error) {
		console.error("Failed to establish WebSocket connection:", error);
		setState({
			connectionStatus: "error",
			error: error instanceof Error ? error.message : "Unknown error",
		});
		return null;
	}
};

const closeConnection = (
	setState: (state: Partial<WebSocketState>) => void,
	conn: WebSocket | null
): void => {
	if (!conn) {
		console.debug("No WebSocket connection to close");
		return;
	}

	conn.close(1000);
	setState({
		isConnected: false,
		conn: null,
		connectionStatus: "disconnected",
		handlers: new Map(),
	});
};

// メッセージ送信処理
const sendMessage = (conn: WebSocket | null, message: ClientMessage): boolean => {
	if (!conn || conn.readyState !== WebSocket.OPEN) {
		console.error("Cannot send message: WebSocket not connected");
		return false;
	}

	try {
		const messageString = JSON.stringify(message);
		console.debug(`Sending WebSocket message: ${message.type}`, message.data);
		conn.send(messageString);
		return true;
	} catch (error) {
		console.error("Failed to send WebSocket message:", error);
		return false;
	}
};

// デフォルトのWebSocket URLを生成
const getDefaultWebSocketUrl = (): string => {
	const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
	return `${protocol}//${window.location.host}/api/ws`;
};

// メインフック
export const useWebSocket = (url?: string, options: WebSocketHookOptions = {}) => {
	const { state, setState } = useWebSocketStore();
	const { autoConnect = false, reconnect = false, reconnectInterval = 3000 } = options;

	const connect = useCallback(
		(wsUrl?: string) => {
			const targetUrl = wsUrl || url || getDefaultWebSocketUrl();
			establishConnection(targetUrl, setState, state.handlers);
		},
		[url, setState, state.handlers]
	);

	const disconnect = useCallback(() => {
		closeConnection(setState, state.conn);
	}, [setState, state.conn]);

	const send = useCallback(
		(message: ClientMessage) => {
			return sendMessage(state.conn, message);
		},
		[state.conn]
	);

	// 自動接続
	useEffect(() => {
		if (autoConnect && !state.isConnected && state.connectionStatus === "disconnected") {
			connect();
		}
	}, [autoConnect, state.isConnected, state.connectionStatus, connect]);

	// 自動再接続
	useEffect(() => {
		if (reconnect && state.connectionStatus === "disconnected" && state.isConnected === false) {
			const timer = setTimeout(() => {
				connect();
			}, reconnectInterval);

			return () => clearTimeout(timer);
		}
	}, [reconnect, state.connectionStatus, state.isConnected, reconnectInterval, connect]);

	// アンマウント時のクリーンアップ
	useEffect(() => {
		return () => {
			if (state.conn) {
				disconnect();
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return {
		isConnected: state.isConnected,
		connectionStatus: state.connectionStatus,
		error: state.error,
		connect,
		disconnect,
		send,
	};
};

// 特定メッセージタイプのハンドラーを登録するフック
export const useWebSocketMessage = <T = unknown>(
	messageType: string,
	callback: (data: T) => void
) => {
	const { state } = useWebSocketStore();

	useEffect(() => {
		const handler: MessageHandler = (payload: unknown) => callback(payload as T);
		registerHandler(messageType, handler, state.handlers);
		
		console.log(`Handler registered for ${messageType}, total handlers: ${state.handlers.size}`);

		return () => {
			state.handlers.delete(messageType);
			console.log(`Handler removed for ${messageType}, total handlers: ${state.handlers.size}`);
		};
	}, [messageType, callback, state.handlers]);
};
