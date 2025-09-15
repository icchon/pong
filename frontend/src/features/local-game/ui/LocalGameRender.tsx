import { Button } from "../../../shared/ui/Button";
import type { LocalGameState } from "../model/types";
import { DEFAULT_SETTINGS } from "../model/gameEngine";

interface LocalGameRenderProps {
	gameState: LocalGameState;
	onPause: () => void;
	onResume: () => void;
	onReset: () => void;
	onBackToMenu: () => void;
}

export const LocalGameRender = ({
	gameState,
	onPause,
	onResume,
	onReset,
	onBackToMenu,
}: LocalGameRenderProps) => {
	const { ball, players, gameStatus, winner } = gameState;

	const renderGameField = () => (
		<div
			className="game-area"
			style={{
				width: DEFAULT_SETTINGS.gameWidth,
				height: DEFAULT_SETTINGS.gameHeight,
				position: "relative",
				overflow: "hidden",
				backgroundColor: "var(--background)",
				border: "4px solid var(--primary)",
				borderRadius: "8px",
			}}
		>
			{/* Player 1 Paddle (Top) */}
			<div
				className="paddle player1-paddle"
				style={{
					top: `${players[0].y}px`,
					left: `${players[0].x}px`,
					width: `${DEFAULT_SETTINGS.paddleWidth}px`,
					height: `${DEFAULT_SETTINGS.paddleHeight}px`,
					position: "absolute",
					backgroundColor: "var(--secondary)",
					border: "3px solid var(--primary)",
					borderRadius: "4px",
					zIndex: 10,
					boxShadow: "0 0 15px var(--secondary)",
				}}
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
					{players[0].name}
				</div>
			</div>

			{/* Player 2 Paddle (Bottom) */}
			<div
				className="paddle player2-paddle"
				style={{
					top: `${players[1].y}px`,
					left: `${players[1].x}px`,
					width: `${DEFAULT_SETTINGS.paddleWidth}px`,
					height: `${DEFAULT_SETTINGS.paddleHeight}px`,
					position: "absolute",
					backgroundColor: "var(--primary)",
					border: "3px solid var(--secondary)",
					borderRadius: "4px",
					zIndex: 10,
					boxShadow: "0 0 15px var(--primary)",
				}}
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
					{players[1].name}
				</div>
			</div>

			{/* Ball */}
			<div
				className="ball"
				style={{
					left: `${ball.x}px`,
					top: `${ball.y}px`,
					width: `${DEFAULT_SETTINGS.ballSize}px`,
					height: `${DEFAULT_SETTINGS.ballSize}px`,
					position: "absolute",
					backgroundColor: "var(--secondary)",
					borderRadius: "50%",
					border: "2px solid var(--primary)",
					boxShadow: "0 0 10px var(--secondary)",
				}}
			/>

			{/* Score and Status Display */}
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
					SCORE
				</div>
				{players[0].name}: <span style={{ color: "var(--secondary)" }}>{players[0].score}</span> <br />
				{players[1].name}: <span style={{ color: "var(--secondary)" }}>{players[1].score}</span> <br />
				<div style={{ marginTop: "8px", fontSize: "12px" }}>
					Status: <span style={{ color: "var(--secondary)" }}>{gameStatus.toUpperCase()}</span>
				</div>
			</div>

			{/* Center Line */}
			<div
				style={{
					position: "absolute",
					top: "50%",
					left: "0",
					width: "100%",
					height: "2px",
					backgroundColor: "var(--primary)",
					opacity: 0.3,
				}}
			/>

			{/* Game Over Overlay */}
			{gameStatus === "finished" && winner && (
				<div
					style={{
						position: "absolute",
						top: "50%",
						left: "50%",
						transform: "translate(-50%, -50%)",
						backgroundColor: "rgba(10, 10, 24, 0.95)",
						padding: "30px",
						borderRadius: "12px",
						border: "2px solid var(--primary)",
						textAlign: "center",
						zIndex: 30,
					}}
				>
					<div
						style={{
							color: "var(--secondary)",
							fontSize: "24px",
							fontWeight: "bold",
							marginBottom: "10px",
						}}
					>
						GAME OVER
					</div>
					<div
						style={{
							color: "var(--primary)",
							fontSize: "18px",
							marginBottom: "20px",
						}}
					>
						{players[winner - 1].name} WINS!
					</div>
					<div style={{ color: "var(--primary)", fontSize: "14px" }}>
						Final Score: {players[0].score} - {players[1].score}
					</div>
				</div>
			)}

			{/* Paused Overlay */}
			{gameStatus === "paused" && (
				<div
					style={{
						position: "absolute",
						top: "50%",
						left: "50%",
						transform: "translate(-50%, -50%)",
						backgroundColor: "rgba(10, 10, 24, 0.95)",
						padding: "30px",
						borderRadius: "12px",
						border: "2px solid var(--primary)",
						textAlign: "center",
						zIndex: 30,
					}}
				>
					<div
						style={{
							color: "var(--secondary)",
							fontSize: "24px",
							fontWeight: "bold",
						}}
					>
						PAUSED
					</div>
				</div>
			)}
		</div>
	);

	const renderControls = () => (
		<div className="mt-4 flex flex-col gap-4">
			<div className="flex gap-4 justify-center">
				{gameStatus === "playing" && (
					<Button text="PAUSE" onClick={onPause} />
				)}
				{gameStatus === "paused" && (
					<Button text="RESUME" onClick={onResume} />
				)}
				<Button text="RESET" onClick={onReset} />
				<Button text="BACK TO MENU" onClick={onBackToMenu} />
			</div>
			<div className="text-center text-sm text-[var(--primary)] orbitron-400">
				<div className="mb-2">Controls:</div>
				<div>Player 1: A/D keys (Left/Right)</div>
				<div>Player 2: ← → Arrow keys (Left/Right)</div>
			</div>
		</div>
	);

	return (
		<>
			{renderGameField()}
			{renderControls()}
		</>
	);
};