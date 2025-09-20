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
	const { ball, players, gameStatus, winner, countdown, showCountdown } = gameState;

	const renderGameField = () => (
		<div
			className="local-game-area"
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

			{/* Countdown Overlay */}
			{showCountdown && countdown !== null && (
				<div
					className="countdown-overlay"
					style={{
						position: "absolute",
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						backgroundColor: "rgba(0, 0, 0, 0.7)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 50,
						borderRadius: "4px",
					}}
				>
					<div
						className="countdown-text orbitron-400 font-bold animate-pulse"
						style={{
							fontSize: countdown === "Go" ? "72px" : "120px",
							color: countdown === "Go" ? "var(--accent)" : "var(--primary)",
							textShadow: "0 0 20px currentColor",
						}}
					>
						{countdown}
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

	return (
		<div className="flex flex-col lg:flex-row gap-6 items-start justify-center">
			{/* Left Sidebar with Controls */}
			<div className="flex flex-col gap-4 w-full lg:w-56">
				{/* Game Controls */}
				<div className="border-1 rounded-md p-4 orbitron-500">
					<h3 className="text-sm font-bold mb-3 text-[var(--secondary)]">CONTROLS</h3>
					<div className="flex flex-col gap-2">
						{gameStatus === "playing" && <Button text="PAUSE" onClick={onPause} />}
						{gameStatus === "paused" && <Button text="RESUME" onClick={onResume} />}
						{gameStatus !== "countdown" && <Button text="RESET" onClick={onReset} />}
						{gameStatus !== "countdown" && (
							<Button text="BACK TO MENU" onClick={onBackToMenu} />
						)}
					</div>
				</div>

				{/* Controls Instructions */}
				<div className="border-1 rounded-md p-4 orbitron-500">
					<h3 className="text-sm font-bold mb-3 text-[var(--secondary)]">KEYS</h3>
					<div className="text-xs text-[var(--primary)] space-y-1">
						<div className="mb-2">
							<div className="font-semibold text-[var(--secondary)]">P1:</div>
							<div>A/D keys</div>
						</div>
						<div>
							<div className="font-semibold text-[var(--secondary)]">P2:</div>
							<div>← → arrows</div>
						</div>
					</div>
				</div>

				{/* Game Status */}
				<div className="border-1 rounded-md p-4 orbitron-500">
					<h3 className="text-sm font-bold mb-3 text-[var(--secondary)]">STATUS</h3>
					<div className="text-xs text-[var(--primary)] space-y-1">
						<div className="text-[var(--secondary)]">{gameStatus.toUpperCase()}</div>
						<div className="mt-3">
							<div className="font-semibold text-[var(--secondary)] mb-1">SCORE</div>
							<div>
								P1:{" "}
								<span className="text-[var(--secondary)]">{players[0].score}</span>
							</div>
							<div>
								P2:{" "}
								<span className="text-[var(--secondary)]">{players[1].score}</span>
							</div>
						</div>
						{winner && (
							<div className="mt-3 p-2 border border-[var(--secondary)] rounded">
								<div className="text-[var(--secondary)] font-bold text-xs">
									WINNER:
								</div>
								<div className="text-sm">P{winner}</div>
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Game Field */}
			<div className="game-area-wrapper">
				<div className="local-game-area-container">{renderGameField()}</div>
			</div>
		</div>
	);
};
