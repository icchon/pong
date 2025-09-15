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
import type {
	TournamentStatusData,
	TournamentBracketData,
	TournamentMatchStartData,
} from "@pong/shared/types/tournament";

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
	}>;
	RenderComponent: React.ComponentType<{
		gameData: GameRenderData | null;
		send: (message: ClientMessage) => boolean;
		isConnected: boolean;
		currentUserId?: number;
		disconnect?: () => void;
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
	const [renderingState, setRenderState] = useState<"lobby" | "playing" | "ready">("lobby");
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
			console.log(`[${gameType}] No roomId found, redirecting to home`);
			navigate("/home");
			return;
		}
	}, [roomId, navigate, gameType]);

	// アクセストークンがない場合はホームにリダイレクト（認証初期化完了後のみチェック）
	useEffect(() => {
		if (roomId && auth?.isInitialized && !accessToken) {
			console.log(
				`[${gameType}] No access token found after initialization, redirecting to home`
			);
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
			console.log(
				`[${gameType}] game.start message received, switching to playing state:`,
				data
			);
			setRenderState("playing");
			setGameResult({ message: "", show: false });
		},
		[gameType]
	);

	const handleGameRender = useCallback(
		(data: GameRenderData) => {
			console.log(`${gameType.toUpperCase()} GAME RENDER DATA RECEIVED:`, {
				ball: data.ball,
				playersCount: data.players.length,
				player1: data.players[0] ? { x: data.players[0].x, y: data.players[0].y } : null,
				player2: data.players[1] ? { x: data.players[1].x, y: data.players[1].y } : null,
			});

			// トーナメントの場合、現在のユーザーがこのゲームに参加しているかチェック
			if (gameType === "tournament") {
				const currentUserId = user?.user_id;
				const isPlayerInGame = data.players.some(
					(player) => parseInt(player.id) === currentUserId
				);

				console.log(
					`[${gameType}] Checking if current user (${currentUserId}) is in this game:`,
					{
						currentUserId,
						playersInGame: data.players.map((p) => ({ id: p.id, name: p.name })),
						isPlayerInGame,
					}
				);

				if (!isPlayerInGame) {
					console.log(
						`[${gameType}] Current user is not playing in this match, but allowing spectating`
					);
					// 観戦者の場合でもゲームデータを受信して表示する
					// return を削除して観戦を許可
				}
			}

			console.log("=== SETTING GAME DATA ===", data);

			// Force re-render by creating new state
			setGameData((prevData) => {
				console.log("=== GAME DATA STATE TRANSITION ===", { from: prevData, to: data });
				return data;
			});

			console.log("=== GAME DATA SET COMPLETED ===");
			if (renderingState !== "playing") {
				console.log(
					`[${gameType}] Setting render state to playing due to game render data`
				);
				setRenderState("playing");
			}
		},
		[renderingState, gameType, user?.user_id]
	);

	const handleGameEnd = useCallback(
		(data: GameEndData) => {
			console.log(`${gameType.toUpperCase()} GAME END RECEIVED:`, data);

			// 結果メッセージを作成
			const player1 = data.players[0];
			const player2 = data.players[1];
			const winner = data.players.find((p) => p.is_winner);
			const loser = data.players.find((p) => !p.is_winner);

			let resultMessage = "";
			let title = gameType === "tournament" ? "Tournament Result" : "Game Result";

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

			console.log(`SETTING ${gameType.toUpperCase()} GAME RESULT:`, {
				title,
				message: resultMessage,
			});

			setGameResult({
				message: resultMessage,
				show: true,
				title: title,
				isTournamentMatch: gameType === "tournament",
			});

			// トーナメントの場合は tournament.status での判定を待つため、一旦ゲームデータだけクリア
			if (gameType === "tournament") {
				console.log(
					`[${gameType}] Tournament match ended, clearing game data and moving to lobby to wait for tournament status`
				);
				setGameData(null);
				setRenderState("lobby"); // ロビーに戻してtournament.statusを待つ
			} else {
				// デュエルの場合は即座にロビーに戻る
				setRenderState("lobby");
				setGameData(null);
			}
		},
		[gameType]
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
			console.log(
				`[${gameType}] ***** tournament.results received (dedicated results event) *****`
			);
			console.log(`[${gameType}] Tournament results - Winner:`, data.winner);
			console.log(`[${gameType}] Tournament results - Status:`, data.status);
			console.log(`[${gameType}] Tournament results - Data:`, JSON.stringify(data, null, 2));

			setTournamentStatus(data);

			// Tournament ended, return to lobby
			console.log(`[${gameType}] ***** Tournament ended, returning to lobby *****`);
			setRenderState("lobby");
		},
		[gameType]
	);

	// Tournament-specific handlers
	const handleTournamentStatus = useCallback(
		(data: TournamentStatusData) => {
			console.log(`[${gameType}] tournament.status received:`, data);
			console.log(`[${gameType}] Tournament status details:`, {
				status: data.status,
				current_match: data.current_match,
				current_round: data.current_round,
				participants: data.total_participants,
				winner: data.winner,
			});

			setTournamentStatus(data);

			// トーナメントの状態に応じてレンダリング状態を調整
			if (data.status === "finished") {
				console.log(`[${gameType}] Tournament finished, showing results popup`);
				console.log(`[${gameType}] Tournament winner:`, data.winner);

				// Tournament finished, return to lobby
				setRenderState("lobby");
			} else {
				// トーナメント進行中は常にロビー画面（ゲーム中以外）
				if (renderingState !== "lobby") {
					console.log(
						`[${gameType}] Tournament in progress, returning to lobby for match coordination`
					);
					setRenderState("lobby");
				}
			}
		},
		[gameType, renderingState]
	);

	const handleTournamentBracket = useCallback(
		(data: TournamentBracketData) => {
			console.log(`[${gameType}] tournament.bracket received:`, data);
			console.log(`[${gameType}] Bracket details:`, {
				tournament_id: data.tournament_id,
				rounds_count: data.rounds?.length,
				rounds: data.rounds,
			});
			setTournamentBracket(data);
		},
		[gameType]
	);

	const handleTournamentMatchStart = useCallback(
		(data: TournamentMatchStartData) => {
			console.log(`[${gameType}] tournament.match.start received:`, data);
			setGameResult({ message: "", show: false });

			// 現在のユーザーが試合に参加しているかチェック
			const currentUser = auth?.user;
			if (
				currentUser &&
				(data.player1_id === currentUser.user_id.toString() ||
					data.player2_id === currentUser.user_id.toString())
			) {
				console.log(
					`[${gameType}] Current user is in this match, staying in lobby for READY button`
				);
				// トーナメントでは常にロビーにとどまり、TournamentLobbyのREADYボタンを使用
				setRenderState("lobby");
			} else {
				console.log(`[${gameType}] Current user not in this match, staying in lobby`);
				setRenderState("lobby");
			}

			// gameDataが既に存在し、両プレイヤーの情報が揃っている場合は直接ゲーム開始
			if (gameData && gameData.players && gameData.players.length === 2) {
				console.log(
					`[${gameType}] Game data already available, checking if we should start playing`
				);
				// プレイヤーの準備状況に関係なく、ゲームデータが送信されていればゲーム進行中
				if (
					currentUser &&
					(data.player1_id === currentUser.user_id.toString() ||
						data.player2_id === currentUser.user_id.toString())
				) {
					console.log(
						`[${gameType}] Current user is playing and game data available, switching to playing state`
					);
					setRenderState("playing");
				}
			}
		},
		[gameType, gameData, auth?.user]
	);

	// Tournament termination handler
	const handleTournamentTermination = useCallback(
		(data: TournamentTerminationData) => {
			console.log(`[${gameType}] tournament.terminated received:`, data);
			console.log(`[${gameType}] Tournament termination details:`, {
				tournamentId: data.tournamentId,
				reason: data.reason,
				disconnectedUserId: data.disconnectedUserId,
				message: data.message,
			});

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
		[gameType, navigate]
	);

	// Tournament end handler for forced termination
	const handleTournamentEnd = useCallback(() => {
		console.log(`[${gameType}] tournament.end received - forced termination`);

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
			console.log(`[${gameType}] Navigating to home due to tournament.end`);
			if (isConnected) {
				disconnect();
			}
			navigate("/home");
		}, 2000);
	}, [gameType, navigate, disconnect, isConnected]);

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
	const matchStartHandler = gameType === "tournament" ? handleTournamentMatchStart : noopHandler;
	const terminationHandler =
		gameType === "tournament" ? handleTournamentTermination : noopHandler;
	const endHandler = gameType === "tournament" ? handleTournamentEnd : noopHandler;

	useWebSocketMessage<TournamentStatusData>("tournament.status", statusHandler);

	useWebSocketMessage<TournamentStatusData>("tournament.results", resultsHandler);

	useWebSocketMessage<TournamentBracketData>("tournament.bracket", bracketHandler);

	useWebSocketMessage<TournamentMatchStartData>("tournament.match.start", matchStartHandler);

	useWebSocketMessage<TournamentTerminationData>("tournament.terminated", terminationHandler);

	useWebSocketMessage("tournament.end", endHandler);

	// レンダリング状態に応じてコンポーネントを切り替え
	const gameRendering = () => {
		switch (renderingState) {
			case "lobby":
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
			{/* Tournament Bracket Widget - Only show in lobby, not during game or spectating */}
			{gameType === "tournament" &&
				renderingState === "lobby" &&
				tournamentStatus &&
				tournamentBracket && (
					<TournamentBracketWidget
						bracketData={tournamentBracket}
						className="absolute top-4 right-4 z-10 scale-50 md:scale-75 origin-top-right"
					/>
				)}
			{/* Debug: Log tournament bracket display conditions */}
			{gameType === "tournament" &&
				(() => {
					console.log(`[GamePage] Tournament bracket display check:`, {
						gameType,
						renderingState,
						tournamentStatus: tournamentStatus?.status,
						hasBracket: !!tournamentBracket,
						shouldShow:
							renderingState === "lobby" &&
							tournamentStatus?.status === "in_progress" &&
							!!tournamentBracket,
					});
					return null;
				})()}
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
											console.log(
												`[${gameType}] Home button clicked (with navigation state)`
											);

											// Prevent duplicate disconnections
											if (isDisconnecting.current) {
												console.log(
													`[${gameType}] Already disconnecting, ignoring duplicate click`
												);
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
