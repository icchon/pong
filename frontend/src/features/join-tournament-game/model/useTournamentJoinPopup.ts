import { useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app/model/AuthContext";

// APIから返されるゲームセッションの型（仮）
type GameSession = {
	gameId: string;
	[key: string]: any;
};

// フックが返す値の型
type UseTournamentJoinPopupReturn = {
	tournamentPopupType: "initial" | "custom";
	setTournamentPopupType: (type: "initial" | "custom") => void;
	handleJoinMatch: (matchId: string) => Promise<void>;
	handleCreateMatch: () => Promise<void>;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
};

type UseTournamentJoinPopupProps = {
	onClose: () => void;
};

export const useTournamentJoinPopup = ({
	onClose,
}: UseTournamentJoinPopupProps): UseTournamentJoinPopupReturn => {
	const [tournamentPopupType, setTournamentPopupType] = useState<
		"initial" | "custom"
	>("initial");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { user } = useContext(AuthContext);

	const resetError = useCallback(() => {
		setError(null);
		setTournamentPopupType("initial");
	}, []);

	// API呼び出しの共通ロジック
	const apiCall = useCallback(
		async (apiFunction: () => Promise<GameSession>) => {
			if (isLoading) return;
			setIsLoading(true);
			setError(null);
			try {
				const gameSession = await apiFunction();
				console.log("API call successful, navigating to tournament:", gameSession);
				navigate("/tournament", { state: { gameSession } });
				onClose();
			} catch (e) {
				const errorMessage =
					e instanceof Error ? e.message : "An unknown error occurred";
				console.error("API call failed:", errorMessage);
				setError(errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[navigate, onClose],
	);

	// 1. トーナメントに参加する
	const handleJoinMatch = useCallback(
		async (matchId: string) => {
			if (!user) return;
			await apiCall(async () => {
				const res = await fetch(`/api/tournament/room/${matchId}/join`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({ user_id: user.user_id }),
				});
				if (!res.ok) {
					const errorData = await res.json().catch(() => ({}));
					throw new Error(
						errorData.message ||
							`Failed to join tournament. Status: ${res.status}`,
					);
				}
				return res.json();
			});
		},
		[apiCall, user],
	);

	// 2. トーナメントを作成する
	const handleCreateMatch = useCallback(async () => {
			if (!user) return;
			await apiCall(async () => {
				const res = await fetch("/api/tournament/room/create", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({ user_id: user.user_id }),
				});
				if (!res.ok) {
					const errorData = await res.json().catch(() => ({}));
					throw new Error(
						errorData.message ||
							`Failed to create tournament. Status: ${res.status}`,
				);
				}
				return res.json();
			});
		},
		[apiCall, user],
	);

	return {
		tournamentPopupType,
		setTournamentPopupType,
		handleJoinMatch,
		handleCreateMatch,
		isLoading,
		error,
		resetError,
	};
};