import React from "react";
import type { TournamentStatusData } from "@pong/shared/types/tournament";

interface TournamentResultsPopupProps {
	tournamentStatus: TournamentStatusData;
	onClose: () => void;
	isVisible: boolean;
}

export const TournamentResultsPopup: React.FC<TournamentResultsPopupProps> = ({
	tournamentStatus,
	onClose,
	isVisible,
}) => {
	if (!isVisible || tournamentStatus.status !== "finished") {
		return null;
	}

	return (
		<div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
			<div className="bg-gradient-to-br from-gray-900 to-black border-2 border-[var(--accent)] rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden animate-[fadeIn_0.5s_ease-out]">
				{/* Header */}
				<div className="bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] p-6 text-center">
					<div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
						<span className="text-4xl">🏆</span>
					</div>
					<h1 className="text-4xl font-bold text-white mb-2 orbitron-400">
						TOURNAMENT COMPLETE!
					</h1>
					<div className="text-xl text-white/90">
						Congratulations to all participants!
					</div>
				</div>

				{/* Content */}
				<div className="p-8">
					{/* Winner Display */}
					<div className="text-center mb-8">
						<h2 className="text-3xl font-bold text-[var(--accent)] mb-4">🎉 WINNER 🎉</h2>
						<div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-2 border-yellow-400 rounded-xl p-6 mb-6">
							<div className="text-3xl font-bold text-yellow-400 orbitron-400">
								{tournamentStatus.winner?.name || "Unknown Player"}
							</div>
							<div className="text-lg text-gray-300 mt-2">
								Champion of the Tournament
							</div>
						</div>
					</div>

					{/* Tournament Summary */}
					<div className="bg-gray-800/50 rounded-xl p-6 mb-6">
						<h3 className="text-2xl font-bold text-[var(--primary)] mb-4 text-center">Tournament Summary</h3>
						<div className="grid grid-cols-2 gap-6">
							<div className="text-center">
								<div className="text-3xl font-bold text-[var(--secondary)]">
									{tournamentStatus.total_rounds}
								</div>
								<div className="text-sm text-gray-400">Total Rounds</div>
							</div>
							<div className="text-center">
								<div className="text-3xl font-bold text-[var(--secondary)]">
									{tournamentStatus.total_participants}
								</div>
								<div className="text-sm text-gray-400">Participants</div>
							</div>
						</div>
					</div>

					{/* Congratulations Message */}
					<div className="text-center mb-8">
						<p className="text-lg text-gray-300 leading-relaxed">
							Thank you for participating in this tournament! 
							Each match was an exciting display of skill and sportsmanship.
						</p>
					</div>

					{/* Close Button */}
					<div className="flex justify-center">
						<button
							onClick={onClose}
							className="px-12 py-4 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] hover:from-[var(--primary)]/90 hover:to-[var(--secondary)]/90 text-white text-xl font-bold rounded-xl transition-all duration-300 orbitron-400 hover:scale-105 shadow-lg"
						>
							CONTINUE
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};

// CSS animation keyframes (add to your global CSS if not already present)
const styles = `
@keyframes fadeIn {
	from {
		opacity: 0;
		transform: scale(0.95);
	}
	to {
		opacity: 1;
		transform: scale(1);
	}
}
`;

// Inject styles
if (typeof document !== 'undefined') {
	const styleSheet = document.createElement("style");
	styleSheet.type = "text/css";
	styleSheet.innerText = styles;
	document.head.appendChild(styleSheet);
}