import type { MatchHistory } from "../../../shared/api/userStats";

// 1. propsの型を定義
interface MatchDetailsPopupProps {
	selectedMatchId: string | null;
	match: MatchHistory;
}

export const MatchDetailsPopup = ({ selectedMatchId, match }: MatchDetailsPopupProps) => {
	if (selectedMatchId !== match.matchId) {
		return null;
	}

	return (
		<div
			style={{ position: "absolute", bottom: "100%", left: "0", zIndex: 10 }}
			className="mb-2 w-64"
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
					<div className="text-xl font-bold text-[var(--primary-text)]">
						{match.score}
					</div>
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
	);
};
