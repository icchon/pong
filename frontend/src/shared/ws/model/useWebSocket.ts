import { useEffect, useCallback, useRef } from "react";
import { useWebSocketStore } from "./store";
import type { MessageHandler, WebSocketHookOptions, WebSocketState } from "./types";
import type { ClientMessage, ServerMessage, ErrorData } from "../../../../../shared/types/events";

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
			reconnectAttempts: 0, // 成功時にリセット
		});
	};

	conn.onclose = (evt) => {
		console.log(`WebSocket connection closed, code: ${evt.code}`);
		setState({
			isConnected: false,
			conn: null,
			connectionStatus: "disconnected",
			lastCloseCode: evt.code, // クローズコードを保存
		});

		// 特定のエラーコードに対する処理
		if (evt.code === 4001) {
			console.log(
				"Newer connection established - this connection was closed (development mode behavior)"
			);
		} else if (evt.code === 4000) {
			console.error("Failed to rejoin room after reload");
			setState({ error: "Failed to rejoin room. Please try again." });
		} else if (evt.code === 4003) {
			console.error("Invalid room state for connection");
			setState({ error: "Cannot connect to room in current state." });
		} else if (evt.code === 4004) {
			console.log(
				"Reconnection not allowed after navigation leave - this is expected behavior"
			);
			// ナビゲーション退出後の再接続は正常な動作なのでエラーではない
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

// モジュールレベルでhandlersを管理
const moduleHandlers = new Map<string, MessageHandler>();

const registerMessageHandler = (conn: WebSocket) => {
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

			const handler = moduleHandlers.get(type);
			if (!handler) {
				console.error(`Unhandled message type: ${type}`);
				console.error(`Available handlers:`, Array.from(moduleHandlers.keys()));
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
	setState: (state: Partial<WebSocketState>) => void
): WebSocket | null => {
	setState({ connectionStatus: "connecting" });

	try {
		const conn = new WebSocket(url);
		registerGeneralHandlers(conn, setState);
		registerMessageHandler(conn);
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

			// 既に接続中または接続済みの場合は何もしない
			if (
				state.conn &&
				(state.conn.readyState === WebSocket.CONNECTING ||
					state.conn.readyState === WebSocket.OPEN)
			) {
				console.log("[useWebSocket] Connection already exists, skipping reconnect");
				return;
			}

			// 既存の接続があれば閉じる
			if (state.conn) {
				console.log("[useWebSocket] Closing existing connection before reconnecting");
				state.conn.close();
			}

			// Manual connection should reset reconnect attempts and clear any previous errors
			setState({
				reconnectAttempts: 0,
				error: undefined,
			});

			establishConnection(targetUrl, setState);
		},
		[url, setState, state.conn]
	);

	const disconnect = useCallback(() => {
		// Reset reconnect attempts and clear errors when manually disconnecting
		setState({
			reconnectAttempts: 0,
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

	// 自動接続
	useEffect(() => {
		if (autoConnect && !state.isConnected && state.connectionStatus === "disconnected") {
			connect();
		}
	}, [autoConnect, state.isConnected, state.connectionStatus, connect]);

	// 自動再接続
	useEffect(() => {
		if (reconnect && state.connectionStatus === "disconnected" && state.isConnected === false) {
			// ナビゲーション退出（4004）の場合は再接続しない
			if (state.lastCloseCode === 4004) {
				console.log(
					"[useWebSocket] Skipping auto-reconnect due to navigation leave (code 4004)"
				);
				return;
			}

			// code 4001 (Newer connection established) の場合も再接続しない（開発環境での重複接続防止）
			if (state.lastCloseCode === 4001) {
				console.log(
					"[useWebSocket] Skipping auto-reconnect due to newer connection (code 4001)"
				);
				return;
			}

			// Normal disconnect (code 1000) from manual leave should not auto-reconnect
			if (state.lastCloseCode === 1000) {
				console.log(
					"[useWebSocket] Skipping auto-reconnect due to normal disconnect (manual leave)"
				);
				return;
			}

			// 再接続は1回だけ（リロード対応）
			const currentAttempts = state.reconnectAttempts || 0;

			if (currentAttempts >= 1) {
				console.log(
					"[useWebSocket] Already attempted reconnect once, stopping auto-reconnect"
				);
				setState({ error: "Failed to reconnect after reload attempt" });
				return;
			}

			console.log(
				`[useWebSocket] Auto-reconnecting in ${reconnectInterval}ms (reload attempt)`
			);
			const timer = setTimeout(() => {
				// 再接続前にもう一度状態をチェック
				if (
					state.conn &&
					(state.conn.readyState === WebSocket.CONNECTING ||
						state.conn.readyState === WebSocket.OPEN)
				) {
					console.log(
						"[useWebSocket] Connection already exists, canceling auto-reconnect"
					);
					return;
				}

				// Double-check that we still need to reconnect
				if (state.reconnectAttempts && state.reconnectAttempts >= 1) {
					console.log(
						"[useWebSocket] Reconnect attempts exceeded during timeout, canceling"
					);
					return;
				}

				console.log("[useWebSocket] Attempting auto-reconnect for reload");
				setState({ reconnectAttempts: currentAttempts + 1 });
				connect();
			}, reconnectInterval);

			return () => clearTimeout(timer);
		}
	}, [
		reconnect,
		state.connectionStatus,
		state.isConnected,
		state.lastCloseCode,
		state.reconnectAttempts,
		reconnectInterval,
		connect,
		state.conn,
		setState,
	]);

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
				console.log("[useWebSocket] Page unloading, sending leave message");
				// Send explicit leave message before closing
				try {
					const leaveMessage = JSON.stringify({
						type: "room.leave",
						data: { reason: "page_unload" },
					});
					state.conn.send(leaveMessage);
				} catch (error) {
					console.warn("[useWebSocket] Failed to send leave message:", error);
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
