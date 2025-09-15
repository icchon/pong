import { useState } from "react";
import { MenuContainer } from "../../widgets/menu-container";

const Local = () => {
	document.title = "LOCAL PONG";

	const [gameState, setGameState] = useState<"menu" | "lobby" | "playing">("menu");

	const handleStartGame = () => {
		setGameState("lobby");
	};

	const handleBackToMenu = () => {
		setGameState("menu");
	};

	const renderCurrentState = () => {
		switch (gameState) {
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
					<div className="flex flex-col justify-center items-center border-1 rounded-md p-8 orbitron-500">
						<h1 className="text-4xl font-bold mb-8 text-[var(--primary)]">GAME SETUP</h1>
						<div className="text-center mb-8">
							<p className="text-lg mb-4">Controls:</p>
							<p className="text-sm mb-2">Player 1: A/D keys (Left/Right)</p>
							<p className="text-sm mb-2">Player 2: ← → Arrow keys (Left/Right)</p>
						</div>
						<div className="flex flex-col space-y-4">
							<button
								className="border-1 px-6 py-3 rounded-lg text-lg font-semibold hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"
								onClick={() => setGameState("playing")}
							>
								START MATCH
							</button>
							<button
								className="border-1 px-6 py-3 rounded-lg text-lg font-semibold hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"
								onClick={handleBackToMenu}
							>
								BACK
							</button>
						</div>
					</div>
				);
			case "playing":
				return (
					<div className="flex flex-col justify-center items-center">
						<h1 className="text-2xl mb-4">GAME WILL BE HERE</h1>
						<button
							className="border-1 px-6 py-3 rounded-lg text-lg font-semibold hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"
							onClick={handleBackToMenu}
						>
							BACK TO MENU
						</button>
					</div>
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