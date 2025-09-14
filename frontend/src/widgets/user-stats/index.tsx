import { useState } from "react";
import { useUserStats, useUserMatchHistory } from "../../shared/api/userStats";
import { StatsGraph } from "./ui/StatsGraph";
import { Popup } from "../../shared/ui/Popup";
import { MatchHistory } from "./ui/MatchHistory";
import { CurrentRating } from "./ui/CurrentRating";

interface UserStatsPopupProps {
	userId?: number;
	onClose: () => void;
}

export const UserStatsPopup = ({ userId, onClose }: UserStatsPopupProps) => {
	const [gameType, setGameType] = useState<"duel" | "tournament">("duel");
	const [currentPage, setCurrentPage] = useState(1);

	// APIからのデータ取得を有効化
	const { stats, loading: statsLoading, error: statsError } = useUserStats(userId, gameType);
	const {
		matchHistory,
		loading: historyLoading,
		error: historyError,
	} = useUserMatchHistory(userId, gameType, currentPage);

	const isLoading = statsLoading || historyLoading;
	const error = statsError || historyError;

	const handleGameTypeChange = (type: "duel" | "tournament") => {
		setGameType(type);
		setCurrentPage(1);
	};

	const tabStyle = (type: "duel" | "tournament") =>
		`border rounded-md px-4 p-2 font-medium cursor-pointer ${
			gameType === type
				? "text-[var(--background)] bg-[var(--primary)]"
				: "text-[var(--primary)] bg-transparent hover:bg-[var(--accent-hover)]"
		}`;

	return (
		<Popup title="Game Statistics" onClose={onClose}>
			{/* 切り替えたぶ */}
			<div className="mb-6">
				<ul className="flex flex-wrap">
					<li className="mr-2">
						<a
							onClick={() => handleGameTypeChange("duel")}
							className={tabStyle("duel")}
						>
							Duel
						</a>
					</li>
					<li>
						<a
							onClick={() => handleGameTypeChange("tournament")}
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
						{/* グラフ出力部分 */}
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
						<CurrentRating {...stats} />
					</div>

					<div>
						<h3 className="text-[var(--secondary)] font-bold mb-2">Match History</h3>
						{historyLoading ? (
							<div>Loading history...</div>
						) : matchHistory && matchHistory.matches.length > 0 ? (
							<MatchHistory
								matchHistory={matchHistory}
								onPageChange={setCurrentPage}
							/>
						) : (
							<h1 className="my-4 text-sm">No match history found</h1>
						)}
					</div>
				</div>
			)}
		</Popup>
	);
};
