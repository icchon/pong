import { useState } from "react";
import type { MatchHistoryResponse } from "../../shared/api/userStats";

// propsの型を定義
interface MatchHistoryProps {
	matchHistory: MatchHistoryResponse;
	onPageChange: (page: number) => void;
}

export const MatchHistory = ({ matchHistory, onPageChange }: MatchHistoryProps) => {
	const { matches, pagination } = matchHistory;
	const { currentPage, totalPages, hasNextPage } = pagination;
	const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

	const handlePrevPage = () => {
		if (currentPage > 1) {
			onPageChange(currentPage - 1);
		}
	};

	const handleNextPage = () => {
		if (hasNextPage) {
			onPageChange(currentPage + 1);
		}
	};

	return (
		<div>
			{matches.length === 0 ? (
				<div className="my-4 text-sm">No matches found.</div>
			) : (
				<>
					<ul className="space-y-1 border border-[var(--border)] rounded-lg p-3">
						{matches.map((match) => (
							<li
								key={match.matchId}
								onClick={() => setSelectedMatchId(selectedMatchId === match.matchId ? null : match.matchId)}
								className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-4 border-b border-[var(--border)] py-1.5 last:border-b-0 cursor-pointer hover:bg-[var(--buttonHover)] px-2"
							>
								<span
									className={`text-sm font-semibold ${
										match.result === "win" ? "text-green-400" : "text-red-400"
									}`}
								>
									{match.result}
								</span>
								<span className="truncate text-sm font-medium text-[var(--primary-text)]">
									vs {match.opponent.displayName}
								</span>
								<span className="text-xs text-gray-400 justify-self-end">
									{new Date(match.playedAt).toLocaleString()}
								</span>

								{/* --- ポップアップ表示 --- */}
								{selectedMatchId === match.matchId && (
									<div
										style={{ position: "absolute", bottom: "100%", left: "0", zIndex: 10 }}
										className="mb-2"
										onClick={(e) => e.stopPropagation()} // 親(li)のクリックイベントを無効化
									>
										<div className="bg-[var(--background)] border border-[var(--border)] rounded-lg shadow-lg p-4 text-sm animate-fade-in-fast">
											<h4 className="font-bold mb-2 text-[var(--primary)] text-center">Match Details</h4>
											<div className="grid grid-cols-3 items-center text-center my-2">
												{/* 自分 */}
												<div className="text-sm">
													<div className="font-bold truncate">{match.me.displayName}</div>
													<div className="text-xs text-gray-400">Rating: {match.me.rating}</div>
												</div>
												{/* スコア */}
												<div className="text-xl font-bold text-[var(--primary-text)]">{match.score}</div>
												{/* 相手 */}
												<div className="text-sm">
													<div className="font-bold truncate">{match.opponent.displayName}</div>
													<div className="text-xs text-gray-400">Rating: {match.opponent.rating}</div>
												</div>
											</div>
											<div className="text-center text-xs text-gray-500 mt-3">
												{new Date(match.playedAt).toLocaleString()}
											</div>
										</div>
									</div>
								)}
							</li>
						))}
					</ul>

					{/* ページネーションUI */}
					<div className="flex justify-between items-center mt-4 text-sm">
						<button
							onClick={handlePrevPage}
							disabled={currentPage === 1}
							className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed"
						>
							Previous
						</button>
						<span>
							Page {currentPage} of {totalPages}
						</span>
						<button
							onClick={handleNextPage}
							disabled={!hasNextPage}
							className="px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed"
						>
							Next
						</button>
					</div>
				</>
			)}
		</div>
	);
};

