import { useEffect, useCallback, useRef } from "react";
import { useWebSocketStore } from "./store";
import type { MessageHandler, WebSocketHookOptions, WebSocketState } from "./types";
import type { ClientMessage, ServerMessage } from "../../../../../shared/types/events";

const registerGeneralHandlers = (
	conn: WebSocket,
	setState: (state: Partial<WebSocketState>) => void,
	getCurrentState: () => WebSocketState
) => {
	conn.onopen = () => {
		// console.log("WebSocket connection established");
		setState({
			isConnected: true,
			connectionStatus: "connected",
			error: undefined,
		});
	};

	conn.onclose = (evt) => {
		// console.log(`[useWebSocket] *** WEBSOCKET CLOSED *** code: ${evt.code}`);
		const currentState = getCurrentState();
		// console.log(`[useWebSocket] State before close:`, {
		// 	manuallyDisconnected: currentState.manuallyDisconnected,
		// 	connectionStatus: currentState.connectionStatus,
		// 	isConnected: currentState.isConnected,
		// });

		setState({
			isConnected: false,
			conn: null,
			connectionStatus: "disconnected",
			lastCloseCode: evt.code, // クローズコードを保存
			manuallyDisconnected: currentState.manuallyDisconnected, // 現在の値を保持
		});

		// console.log(`[useWebSocket] State after close set:`, {
		// 	manuallyDisconnected: currentState.manuallyDisconnected,
		// 	lastCloseCode: evt.code,
		// });

		// 特定のエラーコードに対する処理
		if (evt.code === 4001) {
			// console.log(
			// 	"Newer connection established - this connection was closed (development mode behavior)"
			// );
		} else if (evt.code === 4000) {
			// console.error("Failed to rejoin room after reload");
			setState({ error: "Failed to rejoin room. Please try again." });
		} else if (evt.code === 4003) {
			// console.error("Invalid room state for connection");
			setState({ error: "Cannot connect to room in current state." });
		} else if (evt.code === 4004) {
			// console.log(
			// 	"Reconnection not allowed after navigation leave - this is expected behavior"
			// );
			// ナビゲーション退出後の再接続は正常な動作なのでエラーではない
		}
	};

	conn.onerror = (e) => {
		const errorMessage = e instanceof ErrorEvent ? e.message : "WebSocket error occurred";
		// console.error(`WebSocket error: ${errorMessage}`);
		setState({
			connectionStatus: "error",
			error: errorMessage,
		});
	};
};

// モジュールレベルでhandlersを管理
const moduleHandlers = new Map<string, MessageHandler>();

const registerMessageHandler = (conn: WebSocket) => {
	const handleMessage = async (evt: MessageEvent) => {
		try {
			const message: ServerMessage = JSON.parse(evt.data);
			const { type, data } = message;

			if (!type) {
				// console.error("Message type is missing", message);
				return;
			}

			// console.log(`Message received over WebSocket: ${type}`, data);

			if (type === "error") {
				// const errorData = data as ErrorData;
				// console.error(`WebSocket error: ${errorData.code} - ${errorData.message}`);
				return;
			}

			// Handle built-in message types
			if (type === "welcome") {
				// console.log("WebSocket welcome message received");
				return;
			}

			const handler = moduleHandlers.get(type);
			if (!handler) {
				// console.error(`Unhandled message type: ${type}`);
				// console.error(`Available handlers:`, Array.from(moduleHandlers.keys()));
				return;
			}

			handler(data);
		} catch (error) {
			// console.error("Failed to parse WebSocket message:", evt.data, error);
		}
	};

	conn.onmessage = handleMessage;
};

// Websocketの接続
const establishConnection = (
	url: string,
	setState: (state: Partial<WebSocketState>) => void,
	getCurrentState: () => WebSocketState,
	protocols?: string | string[]
): WebSocket | null => {
	setState({ connectionStatus: "connecting" });

	try {
		// console.log("[WebSocket] Creating connection with URL:", url);
		// console.log("[WebSocket] Using protocols:", protocols);
		const conn = new WebSocket(url, protocols);
		registerGeneralHandlers(conn, setState, getCurrentState);
		registerMessageHandler(conn);
		setState({ conn });
		return conn;
	} catch (error) {
		// console.error("Failed to establish WebSocket connection:", error);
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
		// console.debug("No WebSocket connection to close");
		return;
	}

	conn.close(1000, "Manual disconnect");
	setState({
		isConnected: false,
		conn: null,
		connectionStatus: "disconnected",
		lastCloseCode: 1000, // Ensure close code is set for manual disconnect
	});
};

// メッセージ送信処理
const sendMessage = (conn: WebSocket | null, message: ClientMessage): boolean => {
	if (!conn || conn.readyState !== WebSocket.OPEN) {
		// console.error("Cannot send message: WebSocket not connected");
		return false;
	}

	try {
		const messageString = JSON.stringify(message);
		// console.debug(`Sending WebSocket message: ${message.type}`, message.data);
		conn.send(messageString);
		return true;
	} catch (error) {
		// console.error("Failed to send WebSocket message:", error);
		return false;
	}
};

// メインフック
export const useWebSocket = (url?: string, options: WebSocketHookOptions = {}) => {
	const { state, setState } = useWebSocketStore();
	const { protocols } = options;

	const connect = useCallback(
		(wsUrl?: string) => {
			const targetUrl = wsUrl || url;

			// URLが指定されていない場合は接続しない
			if (!targetUrl) {
				// console.log("[useWebSocket] No URL provided, skipping connection");
				return;
			}

			// 既に接続中または接続済みの場合は何もしない
			if (
				state.conn &&
				(state.conn.readyState === WebSocket.CONNECTING ||
					state.conn.readyState === WebSocket.OPEN)
			) {
				// console.log("[useWebSocket] Connection already exists, skipping reconnect");
				return;
			}

			// 既存の接続があれば閉じる
			if (state.conn) {
				// console.log("[useWebSocket] Closing existing connection before reconnecting");
				state.conn.close();
			}

			// Manual connection should clear any previous errors (but keep manuallyDisconnected flag intact)
			setState({
				error: undefined,
			});

			establishConnection(targetUrl, setState, () => state, protocols);
		},
		[url, setState, state, protocols]
	);

	const disconnect = useCallback(() => {
		// console.log(
		// 	"[useWebSocket] *** DISCONNECT CALLED *** Setting manuallyDisconnected=true and closing connection"
		// );
		// Mark as manually disconnected to prevent auto-reconnection
		setState({
			manuallyDisconnected: true,
			error: undefined,
		});
		closeConnection(setState, state.conn);
	}, [setState, state.conn]);

	const send = useCallback(
		(message: ClientMessage) => {
			return sendMessage(state.conn, message);
		},
		[state.conn]
	);

	const markManualDisconnect = useCallback(() => {
		// console.log(
		// 	"[useWebSocket] *** MARK MANUAL DISCONNECT CALLED *** Setting manuallyDisconnected=true"
		// );
		setState({
			manuallyDisconnected: true,
		});
	}, [setState]);

	// NO automatic reconnection - only manual connection on mount
	useEffect(() => {
		// console.log(`[useWebSocket] No automatic reconnection - manual connection only`);
		// console.log(`[useWebSocket] Current state:`, {
		// 	connectionStatus: state.connectionStatus,
		// 	isConnected: state.isConnected,
		// });

		// No automatic reconnection logic at all
		// Components should explicitly call connect() when they mount
	}, [state.connectionStatus, state.isConnected]);

	// アンマウント時のクリーンアップ
	useEffect(() => {
		return () => {
			if (state.conn) {
				disconnect();
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// ページアンロード時のWebSocket切断処理
	useEffect(() => {
		const handleBeforeUnload = () => {
			if (state.conn && state.conn.readyState === WebSocket.OPEN) {
				// console.log("[useWebSocket] Page unloading, sending leave message");
				// Send explicit leave message before closing
				try {
					const leaveMessage = JSON.stringify({
						type: "room.leave",
						data: { reason: "page_unload" },
					});
					state.conn.send(leaveMessage);
				} catch (error) {
					// console.warn("[useWebSocket] Failed to send leave message:", error);
				}
				state.conn.close(1000, "Page unload");
			}
		};

		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => {
			window.removeEventListener("beforeunload", handleBeforeUnload);
		};
	}, [state.conn]);

	return {
		isConnected: state.isConnected,
		connectionStatus: state.connectionStatus,
		error: state.error,
		connect,
		disconnect,
		send,
		markManualDisconnect,
		manuallyDisconnected: state.manuallyDisconnected,
	};
};

// 特定メッセージタイプのハンドラーを登録するフック
export const useWebSocketMessage = <T = unknown>(
	messageType: string,
	callback: (data: T) => void
) => {
	const callbackRef = useRef(callback);

	// 常に最新のcallbackを保持
	useEffect(() => {
		callbackRef.current = callback;
	});

	useEffect(() => {
		const handler: MessageHandler = (payload: unknown) => {
			callbackRef.current(payload as T);
		};

		// モジュールレベルのhandlersに直接登録
		moduleHandlers.set(messageType, handler);

		return () => {
			moduleHandlers.delete(messageType);
		};
	}, [messageType]);
};
