import { useState, useEffect, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app/model/AuthContext";

// APIから返されるゲームセッションの型（仮）
type GameSession = {
	gameId: string;
	[key: string]: any;
};

// フックが返す値の型
type UseDuelJoinPopupReturn = {
	duelPopupType: "initial" | "random" | "custom";
	setDuelPopupType: (type: "initial" | "random" | "custom") => void;
	handleJoinMatch: (matchId: string) => Promise<void>;
	handleCreateMatch: () => Promise<void>;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
    // handleErrorDismiss: () => void;
};

type UseDuelJoinPopupProps = {
	onClose: () => void;
};

export const useDuelJoinPopup = ({
	onClose,
}: UseDuelJoinPopupProps): UseDuelJoinPopupReturn => {
	const [duelPopupType, setDuelPopupType] = useState<
		"initial" | "random" | "custom"
	>("initial");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { user } = useContext(AuthContext);

	const resetError = useCallback(() => {
		setError(null);
        setDuelPopupType("initial");
	}, []);

	// API呼び出しの共通ロジック
	const apiCall = useCallback(
		async (apiFunction: () => Promise<GameSession>) => {
			if (isLoading) return;
            console.log("DuelJoinPopup api called");
            console.log(user);
			setIsLoading(true);
			setError(null);
			try {
				const gameSession = await apiFunction();
				console.log("API call successful, navigating to duel:", gameSession);
				navigate("/duel", { state: { gameSession } });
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

	// 1. カスタムマッチに参加する
	const handleJoinMatch = useCallback(
		async (matchId: string) => {
			if (!user) return;
			await apiCall(async () => {
				const res = await fetch(`/api/duel/room/${matchId}/join`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({ user_id: user.user_id }),
				});
				if (!res.ok) {
					const errorData = await res.json().catch(() => ({}));
					throw new Error(
						errorData.message || `Failed to join match. Status: ${res.status}`,
					);
				}
				return res.json();
			});
		},
		[apiCall, user],
	);

	// 2. カスタムマッチを作成する
	const handleCreateMatch = useCallback(async () => {
		if (!user) return;
		await apiCall(async () => {
			const res = await fetch("/api/duel/room/create", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ user_id: user.user_id }),
			});
			if (!res.ok) {
				const errorData = await res.json().catch(() => ({}));
				throw new Error(
					errorData.message || `Failed to create match. Status: ${res.status}`,
				);
			}
			return res.json();
		});
	}, [apiCall, user]);

	// 3. ランダムマッチに参加（検索）する
	const findRandomMatch = useCallback(async () => {
		if (!user) return;
		await apiCall(async () => {
            console.log(`random api send user_id ${user.user_id}`)
			const res = await fetch("/api/duel/random/join", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ user_id: user.user_id }),
			});
			if (!res.ok) {
				const errorData = await res.json().catch(() => ({}));
				throw new Error(
					errorData.message ||
						`Failed to find random match. Status: ${res.status}`,
				);
			}
			return res.json();
		});
	}, [apiCall, user]);

	useEffect(() => {
		if (duelPopupType === "random") {
			findRandomMatch();
		}
	}, [duelPopupType, findRandomMatch]);

	return {
		duelPopupType,
		setDuelPopupType,
		handleJoinMatch,
		handleCreateMatch,
		isLoading,
		error,
		resetError,
        // handleErrorDismiss,
	};
};
