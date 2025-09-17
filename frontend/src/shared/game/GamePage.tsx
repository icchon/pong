import { useState, useEffect, useContext, useMemo, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { useUser } from "../../app/model/UserContext";
import { useWebSocket, useWebSocketMessage } from "../ws";
import { Popup } from "../ui/Popup";
import { TournamentBracketWidget } from "../../features/tournament-game/ui/TournamentBracketWidget";
import type { GameRenderData, GameStartData, GameEndData } from "@pong/shared/types/game";
import type { ClientMessage, TournamentTerminationData } from "@pong/shared/types/events";
import type { RoomStatusData } from "@pong/shared/types/room";
import type { TournamentStatusData, TournamentBracketData } from "@pong/shared/types/tournament";

interface GamePageProps {
	gameType: "duel" | "tournament";
	title: string;
	LobbyComponent: React.ComponentType<{
		setRenderState: (state: "lobby" | "playing" | "ready") => void;
		roomId?: string;
		isRandom?: boolean;
		send: (message: ClientMessage) => boolean;
		disconnect: () => void;
		connect: () => void;
		isConnected: boolean;
		roomStatus?: RoomStatusData | null;
		tournamentStatus?: TournamentStatusData | null;
		tournamentBracket?: TournamentBracketData | null;
		connectionStatus?: "disconnected" | "connecting" | "connected" | "error";
		isNavigating?: boolean;
		gameStartReceived?: boolean;
	}>;
	RenderComponent: React.ComponentType<{
		gameData: GameRenderData | null;
		send: (message: ClientMessage) => boolean;
		isConnected: boolean;
		currentUserId?: number;
		disconnect?: () => void;
		countdown?: number | "Go" | null;
		showCountdown?: boolean;
	}>;
}

export const GamePage: React.FC<GamePageProps> = ({
	gameType,
	title,
	LobbyComponent,
	RenderComponent,
}) => {
	document.title = title;

	const navigate = useNavigate();
	const location = useLocation();
	const auth = useContext(AuthContext);
	const { user } = useUser();
	const [renderingState, setRenderStateInternal] = useState<"lobby" | "playing" | "ready">(
		"lobby"
	);

	// Wrapper function to track all setRenderState calls
	const setRenderState = useCallback((newState: "lobby" | "playing" | "ready") => {
		const caller = new Error().stack?.split("\n")[2]?.trim() || "unknown";
		setRenderStateInternal(newState);
	}, []);
	const [gameData, setGameData] = useState<GameRenderData | null>(null);
	const [roomStatus, setRoomStatus] = useState<RoomStatusData | null>(null);
	const [tournamentStatus, setTournamentStatus] = useState<TournamentStatusData | null>(null);
	const [tournamentBracket, setTournamentBracket] = useState<TournamentBracketData | null>(null);
	const [gameResult, setGameResult] = useState<{
		message: string;
		show: boolean;
		title?: string;
		isTournamentMatch?: boolean;
	}>({ message: "", show: false });
	const [countdown, setCountdown] = useState<number | "Go" | null>(null);
	const [showCountdown, setShowCountdown] = useState(false);
	const [gameStartReceived, setGameStartReceived] = useState(false);

	// URLパラメータから値を取得
	const searchParams = new URLSearchParams(location.search);
	const roomIdFromUrl = searchParams.get("roomId") || undefined;
	const isRandomFromUrl = searchParams.get("isRandom") === "true";

	// URLパラメータから値を取得（stateは使わない）
	const roomId = roomIdFromUrl;
	// isRandomの優先度: roomStatus > URLパラメータ
	const isRandom = roomStatus?.isRandom ?? isRandomFromUrl;
	// AuthContextからaccessTokenを取得
	const accessToken = auth.accessToken;

	// roomIdがない場合はホームにリダイレクト
	useEffect(() => {
		if (!roomId) {
			navigate("/home");
			return;
		}
	}, [roomId, navigate, gameType]);

	// アクセストークンがない場合はホームにリダイレクト（認証初期化完了後のみチェック）
	useEffect(() => {
		if (roomId && auth?.isInitialized && !accessToken) {
			navigate("/");
			return;
		}
	}, [roomId, accessToken, auth?.isInitialized, navigate, gameType]);

	const wsUrl = useMemo(() => {
		if (!roomId) return undefined;
		const endpoint = gameType === "duel" ? "duel" : "tournament";
		return `/api/ws/${endpoint}/room?roomId=${roomId}`;
	}, [roomId, gameType]);

	const wsProtocols = useMemo(() => {
		if (!accessToken) {
			return undefined;
		}
		const protocols = [`Bearer.${accessToken}`];
		return protocols;
	}, [accessToken]);

	// アクセストークンが取得できるまでWebSocket URLを無効にする
	const wsUrlWithAuth = useMemo(() => {
		if (!wsUrl || !accessToken) {
			return undefined;
		}
		return wsUrl;
	}, [wsUrl, accessToken]);

	const { send, isConnected, connect, disconnect, connectionStatus } = useWebSocket(
		wsUrlWithAuth,
		{
			protocols: wsProtocols,
		}
	);

	// Prevent duplicate connections in development mode
	const isDisconnecting = useRef(false);
	const [isNavigating, setIsNavigating] = useState(false);

	// 認証初期化完了後に認証状態をチェック
	useEffect(() => {
		if (auth?.isInitialized && !auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isInitialized, auth?.isAuthenticated, navigate]);

	// ゲームハンドラー
	const handleGameStart = useCallback(
		(data: GameStartData) => {
			// Set game start flag to prevent TournamentLobby from overriding render state
			setGameStartReceived(true);

			setGameResult({ message: "", show: false });

			// Set initial game data with ball position from game.start
			const initialGameData = {
				ball: data.ball,
				players: [
					{
						id: "player1",
						name: "Player 1",
						x: 250,
						y: 15,
						score: 0,
					},
					{
						id: "player2",
						name: "Player 2",
						x: 250,
						y: 785,
						score: 0,
					},
				],
			};

			setGameData(initialGameData);

			// Switch to playing state to show game screen - FORCE transition
			setRenderState("playing");

			// Start countdown based on delay (delay: 4 means 3, 2, 1, Go)
			const countdownSeconds = data.delay - 1; // delay: 4 -> countdown: 3, 2, 1

			setCountdown(countdownSeconds);
			setShowCountdown(true);

			// Countdown timer
			let currentCount = countdownSeconds;
			const timer = setInterval(() => {
				currentCount -= 1;
				if (currentCount > 0) {
					setCountdown(currentCount);
				} else {
					setCountdown("Go");
					clearInterval(timer);
					// "Go" will remain until game.render arrives
				}
			}, 1000);
		},
		[setRenderState]
	);

	const handleGameRender = useCallback(
		(data: GameRenderData) => {
			// Hide countdown when game.render arrives
			if (showCountdown) {
				setShowCountdown(false);
				setCountdown(null);
			}

			// Force re-render by creating new state
			setGameData((prevData) => {
				return data;
			});

			if (renderingState !== "playing") {
				setRenderState("playing");
			}
		},
		[renderingState, showCountdown, setRenderState]
	);

	const handleGameEnd = useCallback(
		(data: GameEndData) => {
			// Reset countdown state when game ends
			setShowCountdown(false);
			setCountdown(null);
			// Reset game start flag to allow TournamentLobby to control render state again
			setGameStartReceived(false);

			// 結果メッセージを作成
			const player1 = data.players[0];
			const player2 = data.players[1];
			const winner = data.players.find((p) => p.is_winner);
			const loser = data.players.find((p) => !p.is_winner);

			let resultMessage = "";
			let title = gameType === "tournament" ? "Tournament Result" : "Game Result";

			// 現在のユーザーが試合に参加していたかチェック
			const isCurrentUserInMatch =
				user && data.players.some((p) => p.id === user.user_id.toString());

			if (data.reason === "surrender") {
				title = "Game Ended by Surrender";
				if (winner && loser) {
					resultMessage = `${winner.name} Wins!\n\n${loser.name} surrendered\n\nFinal Score: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
				} else {
					resultMessage = "Game ended by surrender";
				}
			} else if (data.reason === "disconnect") {
				title = "Game Ended by Disconnect";
				if (winner && loser) {
					resultMessage = `${winner.name} Wins!\n\n${loser.name} disconnected\n\nDue to disconnection during the game, ${winner.name} wins\n\nFinal Score: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
				} else {
					resultMessage = "Connection with opponent was lost";
				}
			} else {
				// Normal score victory
				if (winner) {
					title = `${winner.name} Wins!`;
					resultMessage = `Final Score: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
				} else if (player1 && player2) {
					if (player1.score === player2.score) {
						title = "Draw";
						resultMessage = `Final Score: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
					} else {
						resultMessage = `Final Score: ${player1.name} ${player1.score} - ${player2.score} ${player2.name}`;
					}
				} else {
					resultMessage = "Game Over";
				}
			}

			// トーナメントで観戦者の場合はポップアップを表示しない
			const shouldShowPopup = gameType !== "tournament" || isCurrentUserInMatch;

			if (shouldShowPopup) {
				setGameResult({
					message: resultMessage,
					show: true,
					title: title,
					isTournamentMatch: gameType === "tournament",
				});
			}

			// 試合終了時は必ずゲームデータをクリアしてロビーに戻る
			setGameData(null);
			setRenderState("lobby");
		},
		[gameType, user, setRenderState]
	);

	// REMOVED: handleTournamentMatchEnd
	// Tournament match endings are now handled by the normal game.end event
	// which has correct scores, avoiding the duplicate event with 0-0 scores

	// Room status handler
	const handleRoomStatus = useCallback((data: RoomStatusData) => {
		setRoomStatus(data);
	}, []);

	// Tournament results handler - dedicated handler for final results
	const handleTournamentResults = useCallback(
		(data: TournamentStatusData) => {
			setTournamentStatus(data);

			// Tournament ended, return to lobby
			setRenderState("lobby");
		},
		[setRenderState]
	);

	// Tournament-specific handlers
	const handleTournamentStatus = useCallback(
		(data: TournamentStatusData) => {
			setTournamentStatus(data);

			// トーナメントの状態に応じてレンダリング状態を調整
			if (data.status === "finished") {
				// Tournament finished, return to lobby
				setRenderState("lobby");
			} else {
				// トーナメント進行中は常にロビー画面（ゲーム中以外）
				if (renderingState !== "lobby") {
					setRenderState("lobby");
				}
			}
		},
		[renderingState, setRenderState]
	);

	const handleTournamentBracket = useCallback((data: TournamentBracketData) => {
		setTournamentBracket(data);
	}, []);

	// Tournament termination handler
	const handleTournamentTermination = useCallback(
		(data: TournamentTerminationData) => {
			// Clear any current game state and return to lobby
			setGameData(null);
			setRenderState("lobby");

			// Show termination popup
			setGameResult({
				message: data.message,
				show: true,
				title: "Tournament Terminated",
			});

			// Navigate back to home after showing the message
			setTimeout(() => {
				navigate("/home");
			}, 3000);
		},
		[navigate, setRenderState]
	);

	// Tournament end handler for forced termination
	const handleTournamentEnd = useCallback(() => {
		// Clear any current game state
		setGameData(null);
		setRenderState("lobby");

		// Show termination message
		setGameResult({
			message: "Tournament was forcefully terminated due to player disconnections.",
			show: true,
			title: "Tournament Ended",
		});

		// Disconnect WebSocket and navigate to HOME
		setTimeout(() => {
			if (isConnected) {
				disconnect();
			}
			navigate("/home");
		}, 2000);
	}, [navigate, disconnect, isConnected, setRenderState]);

	// ゲームメッセージのリスナーを登録
	useWebSocketMessage<GameStartData>("game.start", handleGameStart);
	useWebSocketMessage<GameRenderData>("game.render", handleGameRender);
	useWebSocketMessage<GameEndData>("game.end", handleGameEnd);

	// Room status listener
	useWebSocketMessage<RoomStatusData>("room.status", handleRoomStatus);

	// Tournament-specific listeners (always call hooks but make handlers conditional)
	const noopHandler = useCallback(() => {}, []);
	const statusHandler = gameType === "tournament" ? handleTournamentStatus : noopHandler;
	const resultsHandler = gameType === "tournament" ? handleTournamentResults : noopHandler;
	const bracketHandler = gameType === "tournament" ? handleTournamentBracket : noopHandler;
	const terminationHandler =
		gameType === "tournament" ? handleTournamentTermination : noopHandler;
	const endHandler = gameType === "tournament" ? handleTournamentEnd : noopHandler;

	useWebSocketMessage<TournamentStatusData>("tournament.status", statusHandler);

	useWebSocketMessage<TournamentStatusData>("tournament.results", resultsHandler);

	useWebSocketMessage<TournamentBracketData>("tournament.bracket", bracketHandler);

	useWebSocketMessage<TournamentTerminationData>("tournament.terminated", terminationHandler);

	useWebSocketMessage("tournament.end", endHandler);

	// レンダリング状態に応じてコンポーネントを切り替え
	const gameRendering = () => {
		switch (renderingState) {
			case "lobby":
				// If game.start was received, skip lobby and go directly to playing state
				if (gameStartReceived) {
					return (
						<RenderComponent
							gameData={gameData}
							send={send}
							isConnected={isConnected}
							currentUserId={user?.user_id}
							disconnect={disconnect}
							countdown={countdown}
							showCountdown={showCountdown}
						/>
					);
				}
				return (
					<LobbyComponent
						setRenderState={setRenderState}
						roomId={roomId}
						isRandom={isRandom}
						send={send}
						disconnect={disconnect}
						connect={connect}
						isConnected={isConnected}
						roomStatus={roomStatus}
						tournamentStatus={tournamentStatus}
						tournamentBracket={tournamentBracket}
						connectionStatus={connectionStatus}
						isNavigating={isNavigating}
						gameStartReceived={gameStartReceived}
					/>
				);
			case "playing":
				return (
					<RenderComponent
						gameData={gameData}
						send={send}
						isConnected={isConnected}
						currentUserId={user?.user_id}
						disconnect={disconnect}
						countdown={countdown}
						showCountdown={showCountdown}
					/>
				);
			case "ready":
				return (
					<div
						style={{
							display: "flex",
							justifyContent: "center",
							alignItems: "center",
							height: "100vh",
							fontSize: "24px",
							color: "white",
						}}
					>
						Preparing for match...
					</div>
				);
			default:
				return null;
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen relative">
			{/* Tournament Bracket Widget - Only show in lobby, not during game */}
			{gameType === "tournament" &&
				renderingState === "lobby" &&
				!gameStartReceived &&
				tournamentStatus &&
				tournamentBracket && (
					<TournamentBracketWidget
						bracketData={tournamentBracket}
						className="absolute top-4 right-4 z-10 scale-50 md:scale-75 origin-top-right"
					/>
				)}

			{gameRendering()}
			{gameResult.show && (
				<Popup
					title={
						gameResult.title ||
						(gameType === "tournament" ? "Tournament Result" : "Game Result")
					}
					message={gameResult.message}
					onClose={() => {}}
					showCloseButton={false}
					buttons={
						gameResult.isTournamentMatch
							? [
									{
										label: "OK",
										onClick: () => {
											setGameResult({ message: "", show: false });
											setRenderState("lobby");
											setGameData(null);
										},
									},
								]
							: [
									{
										label: "Back to Home",
										onClick: () => {
											// Prevent duplicate disconnections
											if (isDisconnecting.current) {
												return;
											}
											isDisconnecting.current = true;

											// Set navigation state to prevent reconnection
											setIsNavigating(true);

											// Navigate FIRST to unmount components immediately
											setGameResult({ message: "", show: false });
											navigate("/home");

											// Then clean up WebSocket
											send({
												type: "room.leave",
												data: { reason: "navigation" },
											});
											disconnect();
										},
									},
									{
										label: "Play Again",
										onClick: () => {
											setGameResult({ message: "", show: false });
											setRenderState("lobby");
											setGameData(null);
										},
									},
								]
					}
				/>
			)}
		</div>
	);
};
