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

	console.log(
		"[TournamentBracket] All rounds:",
		rounds.map((r) => ({ round_number: r.round_number, matches_count: r.matches.length }))
	);

	// Get semifinals (first round with multiple matches) and finals (round with 1 match)
	const semifinalRound = rounds.find((r) => r.matches.length > 1);
	const finalRound = rounds.find((r) => r.matches.length === 1);

	// Get matches for display
	const semifinals = semifinalRound?.matches || [];
	const finals = finalRound?.matches || [];

	// Always show final match, but display ? VS ? if participants aren't determined yet
	let finalMatch = null;

	console.log("[TournamentBracket] Rounds data:", rounds);
	console.log("[TournamentBracket] First round matches:", semifinals);
	console.log("[TournamentBracket] Final round matches:", finals);

	if (finals.length > 0 && finals[0]) {
		const final = finals[0];
		console.log("[TournamentBracket] Final match data:", final);
		// If participants are determined (real names, not TBD), show them
		if (
			final.player1 &&
			final.player2 &&
			final.player1.name !== "TBD" &&
			final.player2.name !== "TBD"
		) {
			finalMatch = final;
		} else {
			// Show placeholder final with ? VS ?
			finalMatch = {
				match_id: "final-placeholder",
				round_number: final.round_number,
				match_order_in_round: final.match_order_in_round,
				player1: { id: "tbd1", name: "?" },
				player2: { id: "tbd2", name: "?" },
				winner_id: null,
				status: "waiting" as const,
				is_bye: false,
			};
		}
	} else {
		// No final match exists yet, show placeholder only if there should be a final
		// (i.e., if we have semifinals, there should be a final)
		if (semifinals.length > 0) {
			finalMatch = {
				match_id: "final-placeholder",
				round_number: (semifinalRound?.round_number || 1) + 1,
				match_order_in_round: 1,
				player1: { id: "tbd1", name: "?" },
				player2: { id: "tbd2", name: "?" },
				winner_id: null,
				status: "waiting" as const,
				is_bye: false,
			};
		}
	}

	const MatchCard: React.FC<{
		match: TournamentMatchInfo;
		isWinner?: boolean;
		roundType?: string;
	}> = ({ match, isWinner = false, roundType = "MATCH" }) => {
		const player1Name = match.player1?.name || "TBD";
		const player2Name = match.player2?.name || "TBD";

		// Determine match status and styling
		const isCurrentMatch = match.status === "in_progress";
		const isFinished = match.status === "finished";
		const isWaiting = match.status === "waiting";

		// Determine winner/loser styling
		const isPlayer1Winner = isFinished && match.winner_id === match.player1?.id;
		const isPlayer2Winner = isFinished && match.winner_id === match.player2?.id;

		// Status indicator
		let statusColor = "text-gray-400";
		let statusText = "";
		let borderColor = "border-gray-500";

		if (isCurrentMatch) {
			statusColor = "text-yellow-400";
			statusText = "LIVE";
			borderColor = "border-yellow-400";
		} else if (isFinished) {
			statusColor = "text-green-400";
			statusText = "FINISHED";
			borderColor = "border-green-400";
		} else if (isWaiting) {
			statusColor = "text-blue-400";
			statusText = "WAITING";
			borderColor = "border-blue-400";
		}

		return (
			<div
				className={`bg-gray-800 border rounded p-2 mb-2 ${borderColor} ${isCurrentMatch ? "shadow-yellow-400/50 shadow-lg" : ""}`}
				style={{ width: "200px", minHeight: "90px" }}
			>
				<div className="flex justify-between items-center mb-1">
					<div className="text-xs text-gray-300">{roundType}</div>
					<div className={`text-xs font-bold ${statusColor}`}>{statusText}</div>
				</div>

				<div
					className={`text-white text-sm p-1 mb-1 rounded flex justify-between items-center ${
						isPlayer1Winner
							? "bg-green-600 font-bold"
							: isPlayer2Winner
								? "bg-gray-600 opacity-75"
								: "bg-gray-700"
					}`}
				>
					<span>{player1Name}</span>
					{isPlayer1Winner && <span className="text-xs text-green-200">WINNER</span>}
				</div>

				<div className="text-xs text-center text-gray-400">vs</div>

				<div
					className={`text-white text-sm p-1 mt-1 rounded flex justify-between items-center ${
						isPlayer2Winner
							? "bg-green-600 font-bold"
							: isPlayer1Winner
								? "bg-gray-600 opacity-75"
								: "bg-gray-700"
					}`}
				>
					<span>{player2Name}</span>
					{isPlayer2Winner && <span className="text-xs text-green-200">WINNER</span>}
				</div>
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
				{finalMatch && <MatchCard match={finalMatch} roundType="FINAL" />}
			</div>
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
