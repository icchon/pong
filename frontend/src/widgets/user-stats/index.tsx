import { useState } from "react";
import type {
	useUserStats,
	useUserMatchHistory,
	UserStatsResponse,
	MatchHistoryResponse,
} from "../../shared/api/userStats";
import { StatsGraph } from "../../shared/ui/StatsGraph";
import { Popup } from "../../shared/ui/Popup";
import { MatchHistory } from "./MatchHistory";
import { CurrentRating } from "./CurrentRating";

interface UserStatsPopupProps {
	userId?: number;
	onClose: () => void;
}

export const UserStatsPopup = ({ userId, onClose }: UserStatsPopupProps) => {
	const [gameType, setGameType] = useState<"duel" | "tournament">("duel");
	const [currentPage, setCurrentPage] = useState(1);

	// サンプルデータの定義
	const sampleRatingData: UserStatsResponse = {
		currentRating: 1300,
		highestRating: 1350,
		totalWins: 30,
		totalLosses: 20,
		lastPlayedAt: new Date().toISOString(),
		ratingHistory: [
			{ recordedAt: new Date(Date.now() - 86400000 * 4).toISOString(), rating: 1200 },
			{ recordedAt: new Date(Date.now() - 86400000 * 3).toISOString(), rating: 1250 },
			{ recordedAt: new Date(Date.now() - 86400000 * 2).toISOString(), rating: 1230 },
			{ recordedAt: new Date(Date.now() - 86400000).toISOString(), rating: 1280 },
			{ recordedAt: new Date().toISOString(), rating: 1300 },
		],
	};

	const sampleMatchData: MatchHistoryResponse = {
		matches: [
			{
				matchId: "1",
				me: { userId: "1", displayName: "You", rating: 1315 },
				opponent: { userId: "2", displayName: "Opponent1", rating: 1285 },
				result: "win",
				score: "21-15",
				playedAt: new Date().toISOString(),
			},
			{
				matchId: "2",
				me: { userId: "1", displayName: "You", rating: 1300 },
				opponent: { userId: "3", displayName: "Opponent2", rating: 1320 },
				result: "loss",
				score: "18-21",
				playedAt: new Date().toISOString(),
			},
			{
				matchId: "3",
				me: { userId: "1", displayName: "You", rating: 1310 },
				opponent: { userId: "4", displayName: "Opponent3", rating: 1290 },
				result: "win",
				score: "21-19",
				playedAt: new Date().toISOString(),
			},
			{
				matchId: "4",
				me: { userId: "1", displayName: "You", rating: 1325 },
				opponent: { userId: "5", displayName: "Opponent4", rating: 1275 },
				result: "win",
				score: "21-10",
				playedAt: new Date().toISOString(),
			},
			{
				matchId: "5",
				me: { userId: "1", displayName: "You", rating: 1310 },
				opponent: { userId: "6", displayName: "Opponent5", rating: 1330 },
				result: "loss",
				score: "18-21",
				playedAt: new Date().toISOString(),
			},
		],
		pagination: {
			currentPage: currentPage,
			totalPages: 3,
			totalMatches: 15,
			hasNextPage: currentPage < 3,
		},
	};

	// APIからのデータ取得をコメントアウトし、サンプルデータを使用
	// const { stats, loading: statsLoading, error: statsError } = useUserStats(userId, gameType);
	// const {
	// 	matchHistory,
	// 	loading: historyLoading,
	// 	error: historyError,
	// } = useUserMatchHistory(userId, gameType, currentPage);

	const { stats, loading: statsLoading, error: statsError } = {
		stats: sampleRatingData,
		loading: false,
		error: null,
	};
	const { matchHistory, loading: historyLoading, error: historyError } = {
		matchHistory: sampleMatchData,
		loading: false,
		error: null,
	};

	const isLoading = statsLoading;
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
						<a onClick={() => handleGameTypeChange("duel")} className={tabStyle("duel")}>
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
							<MatchHistory matchHistory={matchHistory} onPageChange={setCurrentPage} />
						) : (
							<h1 className="my-4 text-sm">No match history found</h1>
						)}
					</div>
				</div>
			)}
		</Popup>
	);
};
