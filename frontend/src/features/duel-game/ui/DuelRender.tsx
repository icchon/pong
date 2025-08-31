import { useEffect, useCallback } from "react";
import type { GameRenderData } from "@pong/shared/types/game";
import type { ClientMessage } from "@pong/shared/types/events";

const GAME_WIDTH = 600;
const PADDLE_HEIGHT = 15;
const PADDLE_WIDTH = 100;
const BALL_SIZE = 15;

interface DuelRenderProps {
	gameData: GameRenderData | null;
	send: (message: ClientMessage) => boolean;
}

export const DuelRender = ({ gameData, send }: DuelRenderProps) => {
	const handleKeyDown = useCallback(
		(event: KeyboardEvent) => {
			let keycode: number | undefined;
			let key_event: "keydown" | "keyup" = "keydown"; // Assuming keydown for now

			switch (event.key) {
				case "ArrowLeft":
					keycode = 37;
					break;
				case "ArrowRight":
					keycode = 39;
					break;
			}

			if (keycode !== undefined) {
				send({
					type: "game.event",
					data: {
						keycode: keycode,
						key_event: key_event,
					},
				});
			}
		},
		[send]
	);

	useEffect(() => {
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [handleKeyDown]);

	if (!gameData) {
		return <div>Waiting for game data...</div>;
	}

	const player1 = gameData.players[0];
	const player2 = gameData.players[1];

	return (
		<>
			<div
				className="bg-orange-200"
				style={{
					width: GAME_WIDTH,
					height: 800, // Use a fixed height for now, or pass from backend
					position: "relative",
					overflow: "hidden",
				}}
			>
				<div
					className="paddle"
					style={{
						top: player1.y,
						left: player1.x,
						width: PADDLE_WIDTH,
						height: PADDLE_HEIGHT,
						position: "absolute",
						backgroundColor: "blue",
					}}
				/>
				<div
					className="paddle"
					style={{
						top: player2.y,
						left: player2.x,
						width: PADDLE_WIDTH,
						height: PADDLE_HEIGHT,
						position: "absolute",
						backgroundColor: "red",
					}}
				/>
				<div
					className="ball"
					style={{
						left: gameData.ball.pos.x,
						top: gameData.ball.pos.y,
						width: BALL_SIZE,
						height: BALL_SIZE,
						position: "absolute",
						backgroundColor: "black",
						borderRadius: "50%",
					}}
				/>
				<div style={{ position: "absolute", top: 10, left: 10, color: "black" }}>
					GameScore <br />
					Player 1: {player1.score} <br />
					Player 2: {player2.score} <br />
				</div>
				{/* {isFinished && <DuelGameFinishPopup />} */}
			</div>
		</>
	);
};