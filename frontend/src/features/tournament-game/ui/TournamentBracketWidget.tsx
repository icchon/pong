import React from "react";
import type { TournamentBracketData, TournamentMatchInfo } from "@pong/shared/types/tournament";

interface TournamentBracketWidgetProps {
	bracketData?: TournamentBracketData | null;
	className?: string;
}

// Custom Tournament Bracket Tree Component
const TournamentBracketTree: React.FC<{ bracketData: TournamentBracketData }> = ({
	bracketData,
}) => {
	if (!bracketData?.rounds || bracketData.rounds.length === 0) {
		return <div className="text-center text-gray-400 p-4">No bracket data available</div>;
	}

	const rounds = [...bracketData.rounds].sort((a, b) => a.round_number - b.round_number);

	// Dynamically get the available rounds
	const firstRound = rounds[0];
	const lastRound = rounds[rounds.length - 1];

	// Get matches for display
	const semifinals = firstRound?.matches || [];
	const finals = lastRound?.matches || [];

	// Use actual final match or create placeholder
	const finalMatch =
		finals.length > 0
			? finals[0]
			: {
					match_id: "final-placeholder",
					round_number: lastRound?.round_number || 2,
					match_order_in_round: 1,
					player1: null,
					player2: null,
					winner_id: null,
					status: "waiting" as const,
					is_bye: false,
				};

	const MatchCard: React.FC<{
		match: TournamentMatchInfo;
		isWinner?: boolean;
		roundType?: string;
	}> = ({ match, isWinner = false, roundType = "MATCH" }) => {
		const player1Name = match.player1?.name || "TBD";
		const player2Name = match.player2?.name || "TBD";

		return (
			<div
				className="bg-gray-800 border border-gray-500 rounded p-2 mb-2"
				style={{ width: "200px", minHeight: "80px" }}
			>
				<div className="text-center text-xs text-gray-300 mb-1">{roundType}</div>
				<div className="bg-gray-700 text-white text-sm p-1 mb-1 rounded">{player1Name}</div>
				<div className="text-xs text-center text-gray-400">vs</div>
				<div className="bg-gray-700 text-white text-sm p-1 mt-1 rounded">{player2Name}</div>
			</div>
		);
	};

	// Determine round types dynamically
	const getRoundType = (roundNumber: number, totalRounds: number) => {
		if (roundNumber === totalRounds) return "FINAL";
		if (roundNumber === totalRounds - 1) return "SEMI-FINAL";
		return `ROUND ${roundNumber}`;
	};

	return (
		<div
			style={{
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				gap: "20px",
				padding: "10px",
			}}
		>
			{/* Semifinals */}
			<div>
				<div
					style={{
						textAlign: "center",
						fontSize: "12px",
						color: "#aaa",
						marginBottom: "10px",
					}}
				>
					ROUND 1
				</div>
				{semifinals.map((match, index) => (
					<MatchCard
						key={match.match_id || `semi-${index}`}
						match={match}
						roundType="SEMI"
					/>
				))}
			</div>

			{/* Final */}
			{finalMatch && (
				<div>
					<div
						style={{
							textAlign: "center",
							fontSize: "12px",
							color: "#aaa",
							marginBottom: "10px",
						}}
					>
						FINAL
					</div>
					<MatchCard match={finalMatch} roundType="FINAL" />
				</div>
			)}
		</div>
	);
};

export const TournamentBracketWidget: React.FC<TournamentBracketWidgetProps> = ({
	bracketData,
	className = "",
}) => {
	if (!bracketData) {
		return null;
	}

	return (
		<div className={`tournament-bracket-widget ${className}`}>
			<div className="bg-black/90 border border-[var(--primary)] rounded-lg p-4 backdrop-blur-sm shadow-2xl">
				<h3 className="text-[var(--primary)] font-bold text-lg mb-4 text-center">
					TOURNAMENT BRACKET
				</h3>
				<div className="tournament-bracket-container">
					<TournamentBracketTree bracketData={bracketData} />
				</div>
			</div>
		</div>
	);
};
