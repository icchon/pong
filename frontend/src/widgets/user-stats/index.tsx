import { useUserStats, useUserMatchHistory } from "../../shared/api/userStats";

interface UserStatsWidgetProps {
	userId?: number;
}

export const UserStatsWidget = ({ userId }: UserStatsWidgetProps) => {
	const { stats, loading: statsLoading, error: statsError } = useUserStats(userId);
	const {
		matchHistory,
		loading: historyLoading,
		error: historyError,
	} = useUserMatchHistory(userId);

	if (statsLoading || historyLoading) {
		return (
			<div className="bg-[var(--background)] border border-[var(--primary)] p-4 rounded-md">
				<div className="text-[var(--primary)]">Loading...</div>
			</div>
		);
	}

	if (statsError || historyError) {
		return (
			<div className="bg-[var(--background)] border border-[var(--primary)] p-4 rounded-md">
				<div className="text-red-400">Error: {statsError || historyError}</div>
			</div>
		);
	}

	if (!stats) {
		return (
			<div className="bg-[var(--background)] border border-[var(--primary)] p-4 rounded-md">
				<div className="text-[var(--primary)]">No stats available</div>
			</div>
		);
	}

	return (
		<div className="bg-[var(--background)] border border-[var(--primary)] p-4 rounded-md space-y-4">
			{/* Stats Section */}
			<div>
				<h3 className="text-[var(--secondary)] font-bold mb-2 orbitron-500">
					Game Statistics
				</h3>
				<div className="grid grid-cols-2 gap-2 text-sm">
					<div className="text-[var(--primary)]">
						<span className="text-[var(--secondary)]">Rating:</span>{" "}
						{stats.currentRating}
					</div>
					<div className="text-[var(--primary)]">
						<span className="text-[var(--secondary)]">Matches:</span>{" "}
						{stats.totalWins + stats.totalLosses}
					</div>
					<div className="text-[var(--primary)]">
						<span className="text-[var(--secondary)]">Wins:</span> {stats.totalWins}
					</div>
					<div className="text-[var(--primary)]">
						<span className="text-[var(--secondary)]">Win Rate:</span>{" "}
						{stats.totalWins + stats.totalLosses > 0
							? (
									(stats.totalWins / (stats.totalWins + stats.totalLosses)) *
									100
								).toFixed(1)
							: 0}
						%
					</div>
				</div>
			</div>

			{/* Match History Section */}
			<div>
				<h3 className="text-[var(--secondary)] font-bold mb-2 orbitron-500">
					Recent Matches
				</h3>
				<div className="space-y-2 text-xs">
					{!matchHistory || !matchHistory.matches || matchHistory.matches.length === 0 ? (
						<div className="text-[var(--primary)]">No matches played yet</div>
					) : (
						matchHistory.matches.map((match, index) => (
							<div
								key={match.matchId}
								className={`p-2 rounded border ${
									match.result === "win"
										? "border-green-500 bg-green-900/20"
										: "border-red-500 bg-red-900/20"
								}`}
							>
								<div className="flex justify-between items-center">
									<span className="text-[var(--primary)]">
										vs {match.opponent.displayName}
									</span>
									<span
										className={
											match.result === "win"
												? "text-green-400"
												: "text-red-400"
										}
									>
										{match.score} ({match.result.toUpperCase()})
									</span>
								</div>
								<div className="text-xs text-[var(--secondary)] mt-1">
									{new Date(match.playedAt).toLocaleDateString()}
								</div>
							</div>
						))
					)}
				</div>
			</div>
		</div>
	);
};
