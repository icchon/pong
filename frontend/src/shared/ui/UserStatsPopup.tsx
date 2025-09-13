import { useState } from "react";
import { useUserStats, useUserMatchHistory } from "../api/userStats";
import { StatsGraph } from "./StatsGraph";
import { Popup } from "./Popup";

interface UserStatsPopupProps {
	userId?: number;
	onClose: () => void;
}

export const UserStatsPopup = ({ userId, onClose }: UserStatsPopupProps) => {
	const [gameType, setGameType] = useState<"duel" | "tournament">("duel");
	const { stats, loading: statsLoading, error: statsError } = useUserStats(userId, gameType);
	const {
		matchHistory,
		loading: historyLoading,
		error: historyError,
	} = useUserMatchHistory(userId, gameType);

	const isLoading = statsLoading || historyLoading;
	const error = statsError || historyError;

	const tabStyle = (type: "duel" | "tournament") =>
		`border rounded-md px-4 p-2 font-medium cursor-pointer ${
			gameType === type
				? "text-[var(--background)] bg-[var(--primary)]"
				: "text-[var(--primary)] bg-transparent hover:bg-[var(--accent-hover)]"
		}`;

	return (
		<Popup title="Game Statistics" onClose={onClose}>
			<div className="mb-4">
				<ul className="flex flex-wrap">
					<li className="mr-2">
						<a onClick={() => setGameType("duel")} className={tabStyle("duel")}>
							Duel
						</a>
					</li>
					<li>
						<a
							onClick={() => setGameType("tournament")}
							className={tabStyle("tournament")}
						>
							Tournament
						</a>
					</li>
				</ul>
			</div>

			{isLoading && <div className="text-[var(--primary)]">Loading...</div>}
			{error && <div className="text-red-400">Error: {error}</div>}
			{stats && (
				<div className="flex space-y-4">
					<div className="pr-5">
						<h3 className="text-[var(--secondary)] font-bold mb-2">Rating History</h3>
						{stats.ratingHistory && stats.ratingHistory.length > 0 ? (
							<StatsGraph
								data={stats.ratingHistory.map((h) => h.rating)}
								labels={stats.ratingHistory.map((h) =>
									new Date(h.recordedAt).toLocaleDateString()
								)}
							/>
						) : (
							<h1 className="my-4 text-sm">No ratings found</h1>
						)}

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
								<span className="text-[var(--secondary)]">Wins:</span>{" "}
								{stats.totalWins}
							</div>
							<div className="text-[var(--primary)]">
								<span className="text-[var(--secondary)]">Win Rate:</span>{" "}
								{stats.totalWins + stats.totalLosses > 0
									? (
											(stats.totalWins /
												(stats.totalWins + stats.totalLosses)) *
											100
										).toFixed(1)
									: 0}
								%
							</div>
						</div>
					</div>
					<div>
						<h3 className="text-[var(--secondary)] font-bold mb-2">Match History</h3>
						{matchHistory?.matches.length === 0 && (
							<div className="my-4 text-sm">No matches found.</div>
						)}
						<ul className="space-y-2">
							{matchHistory?.matches.map((match) => (
								<li key={match.matchId} className="text-[var(--primary)] text-sm">
									{new Date(match.playedAt).toLocaleString()} - {match.result} vs{" "}
									{match.opponent.displayName} ({match.score})
								</li>
							))}
						</ul>
					</div>
				</div>
			)}
		</Popup>
	);
};
