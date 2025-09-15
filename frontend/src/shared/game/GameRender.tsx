import { useEffect, useCallback, useState } from "react";
import { Button } from "../ui/Button";
import type { GameRenderData } from "@pong/shared/types/game";
import type { ClientMessage } from "@pong/shared/types/events";

const GAME_WIDTH = 600;
const PADDLE_HEIGHT = 15;
const PADDLE_WIDTH = 100;
const BALL_SIZE = 15;

interface GameRenderProps {
	gameData: GameRenderData | null;
	send: (message: ClientMessage) => boolean;
	isConnected: boolean;
	currentUserId?: number;
	disconnect?: () => void;
	gameType?: "duel" | "tournament";
}

export const GameRender = ({
	gameData,
	send,
	isConnected,
	currentUserId,
	disconnect,
	gameType = "duel",
}: GameRenderProps) => {
	// デバッグ: GameRenderの再レンダー情報
	console.log("=== GAMERENDER COMPONENT RE-RENDER ===");
	console.log("gameData:", gameData ? "present" : "null", gameData);
	console.log("currentUserId:", currentUserId, "type:", typeof currentUserId);
	console.log("gameType:", gameType);
	console.log("isConnected:", isConnected);
	console.log("send function:", typeof send === "function" ? "present" : "missing");

	const [surrendering, setSurrendering] = useState(false);

	const handleSurrender = useCallback(() => {
		console.log(`=== ${gameType.toUpperCase()} SURRENDER BUTTON CLICKED ===`);

		// 既にsurrender処理中の場合は無視
		if (surrendering) {
			console.log(`${gameType.toUpperCase()} SURRENDER BLOCKED: Already surrendering`);
			return;
		}

		// トーナメントでは現在のユーザーが試合に参加しているかチェック
		if (gameType === "tournament") {
			if (!gameData || !currentUserId) {
				console.log(`${gameType.toUpperCase()} SURRENDER BLOCKED: No game data or user ID`);
				return;
			}

			const isCurrentUserPlaying = gameData.players.some(
				(player) =>
					player.id === currentUserId.toString() ||
					player.id.toString() === currentUserId.toString()
			);
			if (!isCurrentUserPlaying) {
				console.log(
					`${gameType.toUpperCase()} SURRENDER BLOCKED: Current user is not playing in active match`
				);
				return;
			}
		}

		setSurrendering(true);

		try {
			const message: ClientMessage = {
				type: "game.surrender",
				data: {},
			};
			console.log(`Sending ${gameType} surrender message:`, message);
			const success = send(message);
			console.log(`${gameType.toUpperCase()} SURRENDER SEND RESULT:`, success);
			if (!success) {
				console.error(
					`${gameType.toUpperCase()} SURRENDER MESSAGE FAILED TO SEND - WebSocket not ready`
				);
				setSurrendering(false); // 失敗時はフラグをリセット
			} else {
				console.log(`${gameType.toUpperCase()} SURRENDER MESSAGE SENT SUCCESSFULLY`);
				// 成功時は5秒後にフラグをリセット（ゲーム終了の通知が来るまでの時間稼ぎ）
				setTimeout(() => setSurrendering(false), 5000);
			}
		} catch (error) {
			console.error(`${gameType.toUpperCase()} SURRENDER SEND ERROR:`, error);
			setSurrendering(false); // エラー時はフラグをリセット
		}
	}, [send, gameType, gameData, currentUserId, surrendering]);

	const handleLeftClick = useCallback(() => {
		console.log(`=== ${gameType.toUpperCase()} LEFT BUTTON CLICKED ===`);

		// トーナメントでは現在のユーザーが試合に参加しているかチェック
		if (gameType === "tournament") {
			if (!gameData || !currentUserId) {
				console.log(
					`${gameType.toUpperCase()} LEFT BUTTON BLOCKED: No game data or user ID`
				);
				return;
			}

			const isCurrentUserPlaying = gameData.players.some(
				(player) =>
					player.id === currentUserId.toString() ||
					player.id.toString() === currentUserId.toString()
			);
			if (!isCurrentUserPlaying) {
				console.log(
					`${gameType.toUpperCase()} LEFT BUTTON BLOCKED: Current user is not playing in active match`
				);
				return;
			}
		}

		const keydownMessage: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 37,
				key_event: "keydown",
			},
		};
		send(keydownMessage);

		setTimeout(() => {
			const keyupMessage: ClientMessage = {
				type: "game.event",
				data: {
					keycode: 37,
					key_event: "keyup",
				},
			};
			send(keyupMessage);
		}, 100);
	}, [send, gameType, gameData, currentUserId]);

	const handleRightClick = useCallback(() => {
		console.log(`=== ${gameType.toUpperCase()} RIGHT BUTTON CLICKED ===`);

		// トーナメントでは現在のユーザーが試合に参加しているかチェック
		if (gameType === "tournament") {
			if (!gameData || !currentUserId) {
				console.log(
					`${gameType.toUpperCase()} RIGHT BUTTON BLOCKED: No game data or user ID`
				);
				return;
			}

			const isCurrentUserPlaying = gameData.players.some(
				(player) =>
					player.id === currentUserId.toString() ||
					player.id.toString() === currentUserId.toString()
			);
			if (!isCurrentUserPlaying) {
				console.log(
					`${gameType.toUpperCase()} RIGHT BUTTON BLOCKED: Current user is not playing in active match`
				);
				return;
			}
		}

		const keydownMessage: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 39,
				key_event: "keydown",
			},
		};
		send(keydownMessage);

		setTimeout(() => {
			const keyupMessage: ClientMessage = {
				type: "game.event",
				data: {
					keycode: 39,
					key_event: "keyup",
				},
			};
			send(keyupMessage);
		}, 100);
	}, [send, gameType, gameData, currentUserId]);

	useEffect(() => {
		if (!send) return;

		console.log(`REGISTERING ${gameType.toUpperCase()} KEY EVENT LISTENERS`);

		const keyDownListener = (event: KeyboardEvent) => {
			console.log(`GLOBAL ${gameType.toUpperCase()} KEY DOWN EVENT:`, event.key);
			event.preventDefault();

			// 基本的なチェック - currentUserIdは必須
			if (!currentUserId) {
				console.log(`${gameType.toUpperCase()} KEY BLOCKED: No current user ID`);
				return;
			}

			// トーナメント専用の追加チェック（gameDataがある場合のみ）
			if (gameType === "tournament" && gameData) {
				console.log("=== GAMERENDER TOURNAMENT KEY DEBUG ===");
				console.log("gameData:", gameData ? "present" : "null", gameData);
				console.log("currentUserId:", currentUserId, "type:", typeof currentUserId);

				const isCurrentUserPlaying = gameData.players.some(
					(player) =>
						player.id === currentUserId.toString() ||
						player.id.toString() === currentUserId.toString()
				);
				if (!isCurrentUserPlaying) {
					console.log(
						`${gameType.toUpperCase()} KEY BLOCKED: Current user is not playing in active match`
					);
					return;
				}
				console.log(`${gameType.toUpperCase()} KEY ALLOWED: Current user is playing`);
			} else if (gameType === "tournament") {
				console.log(
					`${gameType.toUpperCase()} KEY ALLOWED: No gameData yet, allowing key events`
				);
			}

			let keycode: number | undefined;

			switch (event.key) {
				case "ArrowLeft":
					keycode = 37;
					break;
				case "ArrowRight":
					keycode = 39;
					break;
			}

			if (keycode !== undefined) {
				console.log(`SENDING ${gameType.toUpperCase()} KEY MESSAGE:`, keycode);
				const message: ClientMessage = {
					type: "game.event",
					data: {
						keycode: keycode,
						key_event: "keydown",
					},
				};
				const success = send(message);
				console.log(`${gameType.toUpperCase()} SEND SUCCESS:`, success);
			}
		};

		const keyUpListener = (event: KeyboardEvent) => {
			console.log(`GLOBAL ${gameType.toUpperCase()} KEY UP EVENT:`, event.key);
			event.preventDefault();

			// 基本的なチェック - currentUserIdは必須
			if (!currentUserId) {
				console.log(`${gameType.toUpperCase()} KEY UP BLOCKED: No current user ID`);
				return;
			}

			// トーナメント専用の追加チェック（gameDataがある場合のみ）
			if (gameType === "tournament" && gameData) {
				console.log("=== GAMERENDER TOURNAMENT KEYUP DEBUG ===");
				console.log("gameData:", gameData ? "present" : "null", gameData);
				console.log("currentUserId:", currentUserId, "type:", typeof currentUserId);

				const isCurrentUserPlaying = gameData.players.some(
					(player) =>
						player.id === currentUserId.toString() ||
						player.id.toString() === currentUserId.toString()
				);
				if (!isCurrentUserPlaying) {
					console.log(
						`${gameType.toUpperCase()} KEY UP BLOCKED: Current user is not playing in active match`
					);
					return;
				}
			}

			let keycode: number | undefined;

			switch (event.key) {
				case "ArrowLeft":
					keycode = 37;
					break;
				case "ArrowRight":
					keycode = 39;
					break;
			}

			if (keycode !== undefined) {
				console.log(`SENDING ${gameType.toUpperCase()} KEY UP MESSAGE:`, keycode);
				const message: ClientMessage = {
					type: "game.event",
					data: {
						keycode: keycode,
						key_event: "keyup",
					},
				};
				const success = send(message);
				console.log(`${gameType.toUpperCase()} KEY UP SEND SUCCESS:`, success);
			}
		};

		window.addEventListener("keydown", keyDownListener);
		window.addEventListener("keyup", keyUpListener);

		return () => {
			console.log(`REMOVING ${gameType.toUpperCase()} KEY EVENT LISTENERS`);
			window.removeEventListener("keydown", keyDownListener);
			window.removeEventListener("keyup", keyUpListener);
		};
	}, [send, gameType, gameData, currentUserId]);

	// Render guards after all hooks
	if (!send) {
		console.error(`[GameRender] send function is not provided for ${gameType}!`);
		return <div>Error: Communication function is not available</div>;
	}

	if (!gameData) {
		// Tournament spectator loading screen
		const isSpectator = gameType === "tournament" && currentUserId;
		const spectatorMessage = isSpectator
			? "Loading match data... Please wait for the game to start."
			: "Waiting for game data...";

		return (
			<div className="flex flex-col items-center justify-center h-screen bg-[var(--background)] text-center p-8 relative">
				<div className="text-2xl font-bold text-[var(--primary)] mb-4">
					{gameType === "tournament" ? "TOURNAMENT PONG" : "PONG"}
				</div>
				<div className="text-lg text-[var(--secondary)] mb-4">{spectatorMessage}</div>
				{isSpectator && (
					<div className="text-sm text-gray-400">
						Spectating Mode: Game will display automatically when started
					</div>
				)}
			</div>
		);
	}

	// プレイヤーの表示順序を決定（現在のユーザーを必ず下側に表示）
	const allPlayers = gameData.players;
	const currentPlayer = allPlayers.find((p) => p.id === currentUserId?.toString());
	const opponentPlayer = allPlayers.find((p) => p.id !== currentUserId?.toString());

	// 自分を下側に、相手を上側に配置
	let topPlayer: (typeof allPlayers)[0];
	let bottomPlayer: (typeof allPlayers)[0];

	if (currentPlayer) {
		// 現在のユーザーを下側に固定
		bottomPlayer = {
			...currentPlayer,
			// サーバーから送られてくるY座標に関係なく、画面下部に配置
			y: 800 - 15 * 2, // GAME_HEIGHT - PADDLE_HEIGHT * 2
		};

		if (opponentPlayer) {
			// 相手プレイヤーを上側に固定
			topPlayer = {
				...opponentPlayer,
				// サーバーから送られてくるY座標に関係なく、画面上部に配置
				y: 15, // PADDLE_HEIGHT
			};
		} else {
			topPlayer = bottomPlayer; // フォールバック
		}
		console.log(
			`${gameType.toUpperCase()} PLAYER ASSIGNMENT: Current player at bottom, opponent at top`
		);
	} else {
		// フォールバック: Y座標で決定（自分が特定できない場合）
		const sortedByY = [...allPlayers].sort((a, b) => a.y - b.y);
		topPlayer = sortedByY[0];
		bottomPlayer = sortedByY[1] || sortedByY[0];
		console.log(
			`${gameType.toUpperCase()} PLAYER ASSIGNMENT: Current player not found, using Y coordinate fallback`
		);
	}

	// ボール位置を現在のユーザーの視点に変換
	const transformBallPosition = (ball: typeof gameData.ball) => {
		if (!currentPlayer) return ball.pos;

		// サーバー側のPlayer配置を確認
		const serverPlayer1 = gameData.players.find((p) => p.y <= 100); // 上側プレイヤー (y=15)

		// 現在のユーザーがサーバー側のPlayer1（上側）かPlayer2（下側）かを判定
		const isCurrentPlayerServerTop = currentPlayer.id === serverPlayer1?.id;

		if (isCurrentPlayerServerTop) {
			// 現在のユーザーがサーバー側では上側だが、画面では下側に表示される
			// ボール位置をY軸反転 (800 - y)
			return {
				x: ball.pos.x,
				y: 800 - ball.pos.y,
			};
		} else {
			// 現在のユーザーがサーバー側でも下側なので、ボール位置はそのまま
			return ball.pos;
		}
	};

	const transformedBallPos = transformBallPosition(gameData.ball);

	// トーナメントでは現在のユーザーが試合に参加しているかチェック
	const isCurrentUserPlaying =
		gameType === "tournament"
			? currentUserId &&
				gameData.players.some(
					(player) =>
						player.id === currentUserId.toString() ||
						player.id.toString() === currentUserId.toString()
				)
			: true; // デュエルでは常にプレイ中とみなす

	const titleText = gameType === "tournament" ? "TOURNAMENT PONG" : "PONG";
	const statusText = gameType === "tournament" ? "TOURNAMENT STATUS" : "GAME STATUS";

	return (
		<div className="flex flex-col justify-center items-center w-full h-screen bg-[var(--background)] px-4">
			<div className="w-full max-w-4xl">
				<div className="text-center mb-4">
					<h1 className="text-3xl font-bold text-[var(--primary)] orbitron-400">
						{titleText}
					</h1>
					{gameType === "tournament" && (
						<div className="text-lg text-[var(--secondary)] orbitron-400 mt-2">
							{isCurrentUserPlaying ? "Match in Progress" : "Spectating Match"}
						</div>
					)}
				</div>

				<div
					className="game-area mx-auto"
					style={{
						width: GAME_WIDTH,
						height: 800,
						position: "relative",
						overflow: "hidden",
						backgroundColor: "var(--background)",
						border: "4px solid var(--primary)",
						borderRadius: "8px",
					}}
				>
					{/* Opponent Player Paddle */}
					<div
						className="paddle opponent-paddle"
						key={`opponent-${topPlayer.x}-${topPlayer.y}`}
						style={{
							top: `${topPlayer.y}px`,
							left: `${topPlayer.x}px`,
							width: `${PADDLE_WIDTH}px`,
							height: `${PADDLE_HEIGHT}px`,
							position: "absolute",
							backgroundColor: "var(--secondary)",
							border: "3px solid var(--primary)",
							borderRadius: "4px",
							zIndex: 10,
							boxShadow: "0 0 15px var(--secondary)",
						}}
						title={`${topPlayer.name}: (${topPlayer.x}, ${topPlayer.y})`}
					>
						<div
							style={{
								color: "var(--background)",
								fontSize: "10px",
								textAlign: "center",
								fontWeight: "bold",
								marginTop: "1px",
							}}
						>
							{topPlayer.name}
						</div>
					</div>
					{/* Current Player (You) Paddle */}
					<div
						className="paddle current-player-paddle"
						key={`current-${bottomPlayer.x}-${bottomPlayer.y}`}
						style={{
							top: `${bottomPlayer.y}px`,
							left: `${bottomPlayer.x}px`,
							width: `${PADDLE_WIDTH}px`,
							height: `${PADDLE_HEIGHT}px`,
							position: "absolute",
							backgroundColor: "var(--primary)",
							border: "3px solid var(--secondary)",
							borderRadius: "4px",
							zIndex: 10,
							boxShadow: "0 0 15px var(--primary)",
						}}
						title={`${bottomPlayer.name} (You): (${bottomPlayer.x}, ${bottomPlayer.y})`}
					>
						<div
							style={{
								color: "var(--background)",
								fontSize: "10px",
								textAlign: "center",
								fontWeight: "bold",
								marginTop: "1px",
							}}
						>
							YOU
						</div>
					</div>
					{/* Ball */}
					<div
						className="ball"
						key={`ball-${transformedBallPos.x}-${transformedBallPos.y}`}
						style={{
							left: `${transformedBallPos.x}px`,
							top: `${transformedBallPos.y}px`,
							width: `${BALL_SIZE}px`,
							height: `${BALL_SIZE}px`,
							position: "absolute",
							backgroundColor: "var(--secondary)",
							borderRadius: "50%",
							border: "2px solid var(--primary)",
							boxShadow: "0 0 10px var(--secondary)",
						}}
						title={`Ball: (${transformedBallPos.x}, ${transformedBallPos.y}) [Original: (${gameData.ball.pos.x}, ${gameData.ball.pos.y})]`}
					/>

					<div
						style={{
							position: "absolute",
							top: 10,
							left: 10,
							color: "var(--primary)",
							zIndex: 20,
							backgroundColor: "rgba(10, 10, 24, 0.9)",
							padding: "12px",
							borderRadius: "8px",
							border: "1px solid var(--primary)",
							fontFamily: "Orbitron, sans-serif",
							fontSize: "14px",
						}}
					>
						<div
							style={{
								color: "var(--secondary)",
								fontWeight: "bold",
								marginBottom: "8px",
							}}
						>
							{statusText}
						</div>
						Connection:{" "}
						{isConnected ? (
							<span style={{ color: "var(--primary)" }}>ONLINE</span>
						) : (
							<span style={{ color: "#ff4444" }}>OFFLINE</span>
						)}{" "}
						<br />
						<div
							style={{
								color: "var(--secondary)",
								fontWeight: "bold",
								margin: "8px 0 4px 0",
							}}
						>
							SCORE
						</div>
						{topPlayer.name}:{" "}
						<span style={{ color: "var(--secondary)" }}>{topPlayer.score}</span> <br />
						{bottomPlayer.name}
						{isCurrentUserPlaying ? " (You)" : ""}:{" "}
						<span style={{ color: "var(--secondary)" }}>{bottomPlayer.score}</span>{" "}
						<br />
					</div>
				</div>

				<div className="mt-4 flex flex-col gap-4">
					{isCurrentUserPlaying ? (
						<>
							<div className="flex gap-4 justify-center">
								<Button
									text={surrendering ? "Surrendering..." : "Surrender"}
									disabled={surrendering}
									onClick={() => {
										console.log(
											`${gameType.toUpperCase()} SURRENDER BUTTON WRAPPER CLICKED`
										);
										handleSurrender();
									}}
								/>
							</div>
							<div className="flex gap-4 justify-center">
								<Button
									text="← Left"
									onClick={() => {
										console.log(
											`${gameType.toUpperCase()} LEFT BUTTON WRAPPER CLICKED`
										);
										handleLeftClick();
									}}
								/>
								<Button
									text="Right →"
									onClick={() => {
										console.log(
											`${gameType.toUpperCase()} RIGHT BUTTON WRAPPER CLICKED`
										);
										handleRightClick();
									}}
								/>
							</div>
							<div className="text-center text-sm text-[var(--primary)] orbitron-400">
								Use Arrow Keys or Buttons to Control Paddle
							</div>
						</>
					) : (
						<div className="text-center">
							<div className="text-lg text-[var(--secondary)] orbitron-400">
								{gameType === "tournament" ? "You are spectating this match" : ""}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};
