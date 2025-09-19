import { useState } from "react";
import { MenuContainer } from "../../widgets/menu-container";
import { LocalGameRender, useLocalGame } from "../../features/local-game";

const Local = () => {
	document.title = "LOCAL PONG";

	const [pageState, setPageState] = useState<"menu" | "lobby" | "playing">("menu");
	const { gameState, startGame, pauseGame, resumeGame, resetGame, restartGame } = useLocalGame();

	const handleStartGame = () => {
		setPageState("lobby");
	};

	const handleBackToMenu = () => {
		setPageState("menu");
		resetGame();
	};

	const handleStartMatch = () => {
		setPageState("playing");
		startGame();
	};

	const handleBackToLobby = () => {
		setPageState("lobby");
		resetGame();
	};

	const handleReset = () => {
		restartGame();
	};

	const renderCurrentState = () => {
		switch (pageState) {
			case "menu":
				return (
					<MenuContainer
						title="LOCAL PONG"
						buttons={[
							{ text: "START GAME", onClick: handleStartGame },
							{ text: "BACK TO HOME", onClick: () => window.history.back() },
						]}
					/>
				);
			case "lobby":
				return (
					<div className="flex flex-col justify-center items-center holographic vhs-noise p-8 orbitron-500">
						<h1 className="text-4xl font-bold mb-8 text-[var(--primary)] terminal-text">
							GAME SETUP
						</h1>
						<div className="text-center mb-8">
							<p className="text-lg mb-4">Controls:</p>
							<p className="text-sm mb-2">Player 1: A/D keys (Left/Right)</p>
							<p className="text-sm mb-2">Player 2: ← → Arrow keys (Left/Right)</p>
						</div>
						<div className="flex flex-col space-y-4">
							<button
								className="border-1 px-6 py-3 rounded-lg text-lg font-semibold hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] transition-all duration-300 orbitron-400"
								onClick={handleStartMatch}
							>
								START MATCH
							</button>
							<button
								className="border-1 px-6 py-3 rounded-lg text-lg font-semibold hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] transition-all duration-300 orbitron-400"
								onClick={handleBackToMenu}
							>
								BACK
							</button>
						</div>
					</div>
				);
			case "playing":
				return (
					<LocalGameRender
						gameState={gameState}
						onPause={pauseGame}
						onResume={resumeGame}
						onReset={handleReset}
						onBackToMenu={handleBackToLobby}
					/>
				);
			default:
				return null;
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			{renderCurrentState()}
		</div>
	);
};

export default Local;
