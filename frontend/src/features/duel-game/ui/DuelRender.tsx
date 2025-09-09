import { useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../../shared/ui/Button";
import type { GameRenderData } from "@pong/shared/types/game";
import type { ClientMessage } from "@pong/shared/types/events";

const GAME_WIDTH = 600;
const PADDLE_HEIGHT = 15;
const PADDLE_WIDTH = 100;
const BALL_SIZE = 15;

interface DuelRenderProps {
	gameData: GameRenderData | null;
	send: (message: ClientMessage) => boolean;
	isConnected: boolean;
	currentUserId?: number;
	disconnect?: () => void;
}

export const DuelRender = ({
	gameData,
	send,
	isConnected,
	currentUserId,
	disconnect,
}: DuelRenderProps) => {
	// 全ての React Hooks をコンポーネントの最上位で呼ぶ
	const navigate = useNavigate();

	const handleKeyDown = useCallback(
		(event: KeyboardEvent) => {
			console.log("KEY PRESSED:", event.key);
			event.preventDefault();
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
				console.log("SENDING KEY MESSAGE:", keycode);
				const message: ClientMessage = {
					type: "game.event",
					data: {
						keycode: keycode,
						key_event: "keydown",
					},
				};
				const success = send(message);
				console.log("SEND SUCCESS:", success);
			}
		},
		[send]
	);

	const handleSurrender = useCallback(() => {
		console.log("=== SURRENDER BUTTON CLICKED ===");
		console.log("Send function available:", typeof send);
		console.log("Send function:", send);
		try {
			const message: ClientMessage = {
				type: "game.surrender",
				data: {},
			};
			console.log("Sending surrender message:", message);
			const success = send(message);
			console.log("SURRENDER SEND RESULT:", success);
			if (!success) {
				console.error("SURRENDER MESSAGE FAILED TO SEND - WebSocket not ready");
			} else {
				console.log("SURRENDER MESSAGE SENT SUCCESSFULLY");
			}
		} catch (error) {
			console.error("SURRENDER SEND ERROR:", error);
		}
	}, [send]);

	const handleLeftClick = useCallback(() => {
		console.log("=== LEFT BUTTON CLICKED ===");

		// keydownイベントを送信
		const keydownMessage: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 37,
				key_event: "keydown",
			},
		};
		send(keydownMessage);

		// 短時間後にkeyupイベントを送信してパドルを停止
		setTimeout(() => {
			const keyupMessage: ClientMessage = {
				type: "game.event",
				data: {
					keycode: 37,
					key_event: "keyup",
				},
			};
			send(keyupMessage);
		}, 100); // 100ms後に停止
	}, [send]);

	const handleRightClick = useCallback(() => {
		console.log("=== RIGHT BUTTON CLICKED ===");

		// keydownイベントを送信
		const keydownMessage: ClientMessage = {
			type: "game.event",
			data: {
				keycode: 39,
				key_event: "keydown",
			},
		};
		send(keydownMessage);

		// 短時間後にkeyupイベントを送信してパドルを停止
		setTimeout(() => {
			const keyupMessage: ClientMessage = {
				type: "game.event",
				data: {
					keycode: 39,
					key_event: "keyup",
				},
			};
			send(keyupMessage);
		}, 100); // 100ms後に停止
	}, [send]);

	useEffect(() => {
		if (!send) return;

		console.log("REGISTERING KEY EVENT LISTENERS");

		const keyDownListener = (event: KeyboardEvent) => {
			console.log("GLOBAL KEY DOWN EVENT:", event.key);
			handleKeyDown(event);
		};

		const keyUpListener = (event: KeyboardEvent) => {
			console.log("GLOBAL KEY UP EVENT:", event.key);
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
				const message: ClientMessage = {
					type: "game.event",
					data: {
						keycode: keycode,
						key_event: "keyup",
					},
				};
				send(message);
			}
		};

		window.addEventListener("keydown", keyDownListener);
		window.addEventListener("keyup", keyUpListener);

		return () => {
			console.log("REMOVING KEY EVENT LISTENERS");
			window.removeEventListener("keydown", keyDownListener);
			window.removeEventListener("keyup", keyUpListener);
		};
	}, [handleKeyDown, send]);

	// Render guards after all hooks
	if (!send) {
		console.error("[DuelRender] send function is not provided!");
		return <div>エラー: 通信機能が利用できません</div>;
	}

	if (!gameData) {
		return <div>ゲームデータを待機中...</div>;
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
		console.log("PLAYER ASSIGNMENT: Current player at bottom, opponent at top");
	} else {
		// フォールバック: Y座標で決定（自分が特定できない場合）
		const sortedByY = [...allPlayers].sort((a, b) => a.y - b.y);
		topPlayer = sortedByY[0];
		bottomPlayer = sortedByY[1] || sortedByY[0];
		console.log("PLAYER ASSIGNMENT: Current player not found, using Y coordinate fallback");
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

	// デバッグ: ゲームデータの状態を確認
	console.log("RENDER gameData full:", gameData);
	console.log("RENDER player positions:", {
		currentUserId,
		currentPlayer: currentPlayer ? { id: currentPlayer.id, name: currentPlayer.name } : null,
		opponentPlayer: opponentPlayer
			? { id: opponentPlayer.id, name: opponentPlayer.name }
			: null,
		topPlayer: topPlayer
			? { id: topPlayer.id, name: topPlayer.name, x: topPlayer.x, y: topPlayer.y }
			: null,
		bottomPlayer: bottomPlayer
			? { id: bottomPlayer.id, name: bottomPlayer.name, x: bottomPlayer.x, y: bottomPlayer.y }
			: null,
		originalBall: { x: gameData.ball.pos.x, y: gameData.ball.pos.y },
		transformedBall: transformedBallPos,
	});

	return (
		<>
			<div
				className="game-area"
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
						GAME STATUS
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
					{bottomPlayer.name} (You):{" "}
					<span style={{ color: "var(--secondary)" }}>{bottomPlayer.score}</span> <br />
				</div>
				{/* {isFinished && <DuelGameFinishPopup />} */}
			</div>
			<div className="mt-4 flex flex-col gap-4">
				<div className="flex gap-4">
					<Button
						text="Surrender"
						onClick={() => {
							console.log("SURRENDER BUTTON WRAPPER CLICKED");
							handleSurrender();
						}}
					/>
				</div>
				<div className="flex gap-4 justify-center">
					<Button
						text="← Left"
						onClick={() => {
							console.log("LEFT BUTTON WRAPPER CLICKED");
							handleLeftClick();
						}}
					/>
					<Button
						text="Right →"
						onClick={() => {
							console.log("RIGHT BUTTON WRAPPER CLICKED");
							handleRightClick();
						}}
					/>
				</div>
				<div className="text-center text-sm text-[var(--primary)] orbitron-400">
					Use Arrow Keys or Buttons to Control Paddle
				</div>
			</div>
		</>
	);
};
