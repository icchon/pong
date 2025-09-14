import { useState } from "react";
import type { MatchHistoryResponse } from "../../../shared/api/userStats";
import { MatchDetailsPopup } from "./MatchDetailsPopup";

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
					{/* 試合履歴リスト */}
					<ul className="space-y-1 border border-[var(--border)] rounded-lg p-3">
						{matches.map((match) => (
							<li
								key={match.matchId}
								onClick={() =>
									setSelectedMatchId(
										selectedMatchId === match.matchId ? null : match.matchId
									)
								}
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

								{selectedMatchId === match.matchId && (
									<MatchDetailsPopup
										selectedMatchId={selectedMatchId}
										match={match}
									/>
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
