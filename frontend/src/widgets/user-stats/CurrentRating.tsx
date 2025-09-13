import type { UserStatsResponse } from "../../shared/api/userStats";

export const CurrentRating = (stats: UserStatsResponse) => {
    return (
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
    )
}