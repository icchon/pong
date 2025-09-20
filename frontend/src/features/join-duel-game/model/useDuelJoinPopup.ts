import { useState, useEffect, useCallback, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app/model/AuthContext";

// APIから返されるゲームセッションの型（仮）
type GameSession = {
	roomId: string;
	isRandom?: boolean;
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

export const useDuelJoinPopup = ({ onClose }: UseDuelJoinPopupProps): UseDuelJoinPopupReturn => {
	const [duelPopupType, setDuelPopupType] = useState<"initial" | "random" | "custom">("initial");
	const [isLoading, setIsLoading] = useState(false);
	const isLoadingRef = useRef(isLoading);
	isLoadingRef.current = isLoading;
	const [error, setError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { authFetch, isAuthenticated } = useContext(AuthContext);

	const resetError = useCallback(() => {
		setError(null);
		setDuelPopupType("initial");
	}, []);

	// API呼び出しの共通ロジック
	const apiCall = useCallback(
		async (apiFunction: () => Promise<GameSession>) => {
			if (isLoading) {
				return;
			}
			setIsLoading(true);
			setError(null);
			try {
				const gameSession = await apiFunction();
				// URLパラメータも設定してページリロード時にも対応
				const params = new URLSearchParams({
					roomId: gameSession.roomId.toString(),
					isRandom: (gameSession.isRandom || false).toString(),
				});

				navigate(`/duel?${params.toString()}`);
				onClose();
			} catch (e) {
				const errorMessage = e instanceof Error ? e.message : "An unknown error occurred";
				// console.error("API call failed:", errorMessage);
				setError(errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[navigate, onClose, isLoading] // authFetch, isAuthenticated, accessTokenは不要
	);

	// 1. カスタムマッチに参加する
	const handleJoinMatch = useCallback(
		async (matchId: string) => {
			if (!isAuthenticated) {
				throw new Error("User not authenticated. Please log in.");
			}
			await apiCall(async () => {
				const res = await authFetch(`/api/duel/room/${matchId}/join`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({}),
				});
				const resJson = await res.json();
				if (!res.ok) {
					throw new Error(
						resJson.message || `Failed to join match. Status: ${res.status}`
					);
				}
				return { roomId: resJson.roomMatchingId, isRandom: false };
			});
		},
		[apiCall, authFetch, isAuthenticated] // userを削除
	);

	// 2. カスタムマッチを作成する
	const handleCreateMatch = useCallback(
		async () => {
			if (!isAuthenticated) {
				throw new Error("User not authenticated. Please log in.");
			}
			await apiCall(async () => {
				const res = await authFetch("/api/duel/room/create", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({}),
				});
				const resJson = await res.json();
				if (!res.ok) {
					throw new Error(
						resJson.message || `Failed to create match. Status: ${res.status}`
					);
				}
				return { roomId: resJson.roomMatchingId, isRandom: false };
			});
		},
		[apiCall, authFetch, isAuthenticated] // userを削除
	);

	// 3. ランダムマッチに参加（検索）する
	const findRandomMatch = useCallback(async () => {
		if (isLoadingRef.current) {
			return;
		}
		if (!isAuthenticated) {
			throw new Error("User not authenticated. Please log in.");
		}

		setIsLoading(true);
		setError(null);

		try {
			const res = await authFetch("/api/duel/random/join", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({}),
			});
			const resJson = await res.json();

			if (!res.ok) {
				throw new Error(
					resJson.message || `Failed to find random match. Status: ${res.status}`
				);
			}

			const gameSession = { roomId: resJson.roomMatchingId, isRandom: true };

			// URLパラメータも設定してページリロード時にも対応
			const params = new URLSearchParams({
				roomId: gameSession.roomId.toString(),
				isRandom: (gameSession.isRandom || false).toString(),
			});
			navigate(`/duel?${params.toString()}`);
			onClose();
		} catch (e) {
			const errorMessage = e instanceof Error ? e.message : "An unknown error occurred";
			// console.error("API call failed:", errorMessage);
			setError(errorMessage);
		} finally {
			setIsLoading(false);
		}
	}, [isAuthenticated, authFetch, navigate, onClose]);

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
