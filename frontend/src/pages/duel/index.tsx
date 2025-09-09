import { useState, useEffect, useContext, useMemo, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { DuelLobby, DuelRender } from "../../features/duel-game/index";
import { useWebSocket, useWebSocketMessage } from "../../shared/ws";
import { Popup } from "../../shared/ui/Popup";
import type { GameRenderData, GameStartData, GameEndData } from "@pong/shared/types/game";

const Duel = () => {
	document.title = "DUEL GAME";

	const navigate = useNavigate();
	const location = useLocation();
	const auth = useContext(AuthContext);
	const [renderingState, setRenderState] = useState<"lobby" | "playing">("lobby");
	const [gameData, setGameData] = useState<GameRenderData | null>(null);
	const [gameResult, setGameResult] = useState<{
		message: string;
		show: boolean;
		title?: string;
	}>({ message: "", show: false });

	// URLパラメータからroomIdを取得（リロード対応）
	const searchParams = new URLSearchParams(location.search);
	const roomIdFromUrl = searchParams.get("roomId");
	const isRandomFromUrl = searchParams.get("isRandom") === "true";

	// デバッグ: リロード時の状態をログ出力
	console.log("[Duel] Page initialized/reloaded with:", {
		pathname: location.pathname,
		search: location.search,
		hasLocationState: !!location.state,
		authInitialized: auth?.isInitialized,
		authAuthenticated: auth?.isAuthenticated,
		hasAccessToken: !!auth?.accessToken,
		renderingState: renderingState,
		roomIdFromUrl,
		isRandomFromUrl,
	});

	// location.stateまたはURLパラメータからroomIdを取得
	const roomId = location.state?.gameSession?.roomId || roomIdFromUrl;
	const isRandom = location.state?.gameSession?.isRandom ?? isRandomFromUrl;
	const passedAccessToken = location.state?.accessToken;
	const accessToken = passedAccessToken || auth.accessToken;

	// roomIdまたはaccessTokenがない場合はホームにリダイレクト
	useEffect(() => {
		if (!roomId) {
			console.log("[Duel] No roomId found, redirecting to home");
			navigate("/home");
			return;
		}
		if (!accessToken) {
			console.log("[Duel] No access token found, redirecting to home");
			navigate("/");
			return;
		}
	}, [roomId, accessToken, navigate]);

	const wsUrl = useMemo(() => {
		if (!roomId || !accessToken) return undefined;
		const url = new URL(`wss://${window.location.host}/api/ws/duel/room`);
		url.searchParams.set("roomId", roomId);
		url.searchParams.set("token", accessToken);
		return url.toString();
	}, [roomId, accessToken]);

	const { send, isConnected, connect, disconnect } = useWebSocket(wsUrl, {
		autoConnect: true, // wsUrlが設定されれば自動接続
		reconnect: true, // 切断時自動再接続を有効
		reconnectInterval: 1000, // 1秒間隔で再接続を試行（無限再接続を防ぐ）
	});

	// connectをrefに保存して安定した参照を保持
	const connectRef = useRef(connect);
	useEffect(() => {
		connectRef.current = connect;
	}, [connect]);

	// 認証初期化完了後に認証状態をチェック
	useEffect(() => {
		if (auth?.isInitialized && !auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isInitialized, auth?.isAuthenticated, navigate]);

	// ハンドラーの再登録を避けるため安定したコールバック
	const handleGameStart = useCallback((data: GameStartData) => {
		console.log("[Duel] game.start message received, switching to playing state:", data);
		setRenderState("playing");
		// ゲーム開始時はゲーム結果ポップアップを非表示
		setGameResult({ message: "", show: false });
	}, []);

	const handleGameRender = useCallback(
		(data: GameRenderData) => {
			console.log("GAME RENDER DATA RECEIVED:", {
				ball: data.ball,
				playersCount: data.players.length,
				player1: data.players[0] ? { x: data.players[0].x, y: data.players[0].y } : null,
				player2: data.players[1] ? { x: data.players[1].x, y: data.players[1].y } : null,
			});
			setGameData(data);
			// ゲームデータを受信した場合、プレイ状態に切り替え
			if (renderingState !== "playing") {
				console.log("[Duel] Setting render state to playing due to game render data");
				setRenderState("playing");
			}
		},
		[renderingState]
	);

	const handleGameEnd = useCallback((data: GameEndData) => {
		console.log("GAME END RECEIVED:", data);

		// 結果メッセージを作成
		const player1 = data.players[0];
		const player2 = data.players[1];
		const winner = data.players.find((p) => p.is_winner);
		const loser = data.players.find((p) => !p.is_winner);

		let resultMessage = "";
		let title = "ゲーム結果";

		if (data.reason === "surrender") {
			title = "降参により終了";
			if (winner && loser) {
				resultMessage = `${winner.name} の勝利\n\n${loser.name} が降参しました\n\n最終スコア: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
			} else {
				resultMessage = "降参により終了";
			}
		} else if (data.reason === "disconnect") {
			title = "接続切断により終了";
			if (winner && loser) {
				resultMessage = `${winner.name} の勝利\n\n${loser.name} の接続が切断されました\n\nゲーム途中での切断のため、${winner.name} の勝利となります\n\n最終スコア: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
			} else {
				resultMessage = "相手プレイヤーとの接続が切断されました";
			}
		} else {
			// 通常のスコア勝利
			if (winner) {
				title = `${winner.name} の勝利！`;
				resultMessage = `最終スコア: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
			} else if (player1 && player2) {
				if (player1.score === player2.score) {
					title = "引き分け";
					resultMessage = `最終スコア: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
				} else {
					resultMessage = `最終スコア: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
				}
			} else {
				resultMessage = "ゲーム終了";
			}
		}

		console.log("SETTING GAME RESULT:", { title, message: resultMessage });

		// 結果ポップアップを表示
		setGameResult({ message: resultMessage, show: true, title: title });
		setRenderState("lobby");
		setGameData(null);
	}, []);

	// ゲームメッセージのリスナーを登録
	useWebSocketMessage<GameStartData>("game.start", handleGameStart);
	useWebSocketMessage<GameRenderData>("game.render", handleGameRender);
	useWebSocketMessage<GameEndData>("game.end", handleGameEnd);

	// WebSocket接続状態をログ出力
	useEffect(() => {
		console.log("[Duel] WebSocket connection status:", {
			hasWsUrl: !!wsUrl,
			isConnected,
			wsUrl: wsUrl ? wsUrl.substring(0, 50) + "..." : null,
		});
	}, [wsUrl, isConnected]);

	// WebSocket状態の変化をログ出力
	useEffect(() => {
		console.log("[Duel] WebSocket state changed:", { isConnected });
	}, [isConnected]);

	// WebSocket接続状態の監視（サーバーが自動で状態を送信）
	useEffect(() => {
		// 接続状態の変更を監視（必要に応じてログ出力可能）
	}, [isConnected, roomId, auth?.user?.user_id]);

	// WebSocketで受け取ったメッセージタイプに応じてレンダリング状態を更新
	const duelRendering = () => {
		switch (renderingState) {
			case "lobby":
				return (
					<DuelLobby
						setRenderState={setRenderState}
						roomId={roomId}
						isRandom={isRandom}
						send={send}
						disconnect={disconnect}
					/>
				);
			case "playing":
				return (
					<DuelRender
						gameData={gameData}
						send={send}
						isConnected={isConnected}
						currentUserId={auth?.user?.user_id}
						disconnect={disconnect}
					/>
				);
			default:
				return null;
		}
	};
	return (
		<div className="flex flex-col justify-center items-center h-screen">
			{duelRendering()}
			{gameResult.show && (
				<Popup
					title={gameResult.title || "ゲーム結果"}
					message={gameResult.message}
					onClose={() => {}}
					showCloseButton={false}
					buttons={[
						{
							label: "ホームに戻る",
							onClick: () => {
								console.log(
									"[Duel] Home button clicked, sending leave message and disconnecting WebSocket"
								);
								// 明示的にルーム退出メッセージを送信
								send({
									type: "room.leave",
									data: { reason: "navigation" },
								});
								// WebSocket切断
								disconnect();
								setGameResult({ message: "", show: false });
								navigate("/home");
							},
						},
						{
							label: "もう一度プレイ",
							onClick: () => {
								setGameResult({ message: "", show: false });
								setRenderState("lobby");
								setGameData(null);
							},
						},
					]}
				/>
			)}
		</div>
	);
};

export default Duel;
