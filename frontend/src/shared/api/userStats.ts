import { useContext, useState, useEffect, useCallback } from "react";
import { AuthContext } from "../../app";
import { useUser } from "../../app/model/UserContext";

export interface RatingDataPoint {
	rating: number;
	recordedAt: string;
}

export interface UserStatsResponse {
	currentRating: number;
	highestRating: number;
	totalWins: number;
	totalLosses: number;
	lastPlayedAt: string;
	ratingHistory: RatingDataPoint[];
}

export interface MatchHistory {
	matchId: string;
	me: {
		userId: string;
		displayName: string;
		rating: number;
	};
	opponent: {
		userId: string;
		displayName: string;
		rating: number;
	};
	result: "win" | "lose";
	score: string;
	playedAt: string;
}

export interface MatchHistoryResponse {
	matches: MatchHistory[];
	pagination: {
		currentPage: number;
		totalPages: number;
		totalMatches: number;
		hasNextPage: boolean;
	};
}

export const useUserStats = (userId?: number, gameType = "duel") => {
	const { authFetch } = useContext(AuthContext);
	const { user } = useUser();
	const [stats, setStats] = useState<UserStatsResponse | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const targetUserId = userId || user?.user_id;

	const fetchStats = useCallback(async () => {
		if (!targetUserId || !authFetch) return;

		setLoading(true);
		setError(null);

		try {
			const url = `/api/users/${targetUserId}/stats?game_type=${gameType}`;
			console.log(`[useUserStats] Fetching: ${url}`);

			const response = await authFetch(url);
			if (!response.ok) {
				throw new Error(`Failed to fetch user stats: ${response.status}`);
			}
			const data = await response.json();
			console.log(`[useUserStats] Response:`, data);
			setStats(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to fetch stats");
		} finally {
			setLoading(false);
		}
	}, [targetUserId, authFetch, gameType]);

	useEffect(() => {
		fetchStats();
	}, [fetchStats]);

	return { stats, loading, error, refetch: fetchStats };
};

export const useUserMatchHistory = (userId?: number, gameType = "duel", page = 1, limit = 5) => {
	const { authFetch } = useContext(AuthContext);
	const { user } = useUser();
	const [matchHistory, setMatchHistory] = useState<MatchHistoryResponse | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const targetUserId = userId || user?.user_id;

	const fetchMatchHistory = useCallback(async () => {
		if (!targetUserId || !authFetch) return;

		setLoading(true);
		setError(null);

		try {
			const url = `/api/users/${targetUserId}/matches?game_type=${gameType}&page=${page}&limit=${limit}`;
			console.log(`[useUserMatchHistory] Fetching: ${url}`);

			const response = await authFetch(url);
			if (!response.ok) {
				throw new Error(`Failed to fetch match history: ${response.status}`);
			}
			const data = await response.json();
			console.log(`[useUserMatchHistory] Response:`, data);
			setMatchHistory(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to fetch match history");
		} finally {
			setLoading(false);
		}
	}, [targetUserId, authFetch, gameType, page, limit]);

	useEffect(() => {
		fetchMatchHistory();
	}, [fetchMatchHistory]);

	return { matchHistory, loading, error, refetch: fetchMatchHistory };
};
