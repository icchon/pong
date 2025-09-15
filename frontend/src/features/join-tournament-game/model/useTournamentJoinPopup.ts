import { useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app/model/AuthContext";
import type { TournamentSize } from "../ui/TournamentSizeSelectionPopup";

// APIから返されるゲームセッションの型（仮）
type GameSession = {
	matchingId: string;
};

// フックが返す値の型
type UseTournamentJoinPopupReturn = {
	tournamentPopupType: "initial" | "custom" | "sizeSelection";
	setTournamentPopupType: (type: "initial" | "custom" | "sizeSelection") => void;
	handleJoinMatch: (matchId: string) => Promise<void>;
	handleCreateMatch: (size?: TournamentSize) => Promise<void>;
	handleSelectSize: (size: TournamentSize) => void;
	handleBackToMain: () => void;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
	showSizeSelection: boolean;
};

type UseTournamentJoinPopupProps = {
	onClose: () => void;
};

export const useTournamentJoinPopup = ({
	onClose,
}: UseTournamentJoinPopupProps): UseTournamentJoinPopupReturn => {
	const [tournamentPopupType, setTournamentPopupType] = useState<
		"initial" | "custom" | "sizeSelection"
	>("initial");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [, setSelectedSize] = useState<TournamentSize>(4);
	const navigate = useNavigate();
	const { authFetch, isAuthenticated, accessToken } = useContext(AuthContext);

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
				navigate(`/tournament?roomId=${gameSession.matchingId}`);
				onClose();
			} catch (e) {
				const errorMessage = e instanceof Error ? e.message : "An unknown error occurred";
				console.error("API call failed:", errorMessage);
				setError(errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[navigate, onClose, isLoading]
	);

	// 1. トーナメントに参加する
	const handleJoinMatch = useCallback(
		async (matchId: string) => {
			if (!isAuthenticated) {
				throw new Error("User not authenticated. Please log in.");
			}
			await apiCall(async () => {
				const res = await authFetch(`/api/tournament/room/${matchId}/join`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({}),
				});
				const resJson = await res.json();
				if (!res.ok) {
					throw new Error(
						resJson.message || `Failed to join tournament. Status: ${res.status}`
					);
				}
				return { matchingId: resJson.roomMatchingId };
			});
		},
		[apiCall, authFetch, isAuthenticated]
	);

	// 2. トーナメントを作成する
	const handleCreateMatch = useCallback(
		async (size?: TournamentSize) => {
			if (!isAuthenticated) {
				throw new Error("User not authenticated. Please log in.");
			}

			// サイズが指定されていない場合は、サイズ選択画面に移行
			if (!size) {
				setTournamentPopupType("sizeSelection");
				return;
			}

			await apiCall(async () => {
				const res = await authFetch("/api/tournament/room/create", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ maxParticipants: size }),
				});
				const resJson = await res.json();
				if (!res.ok) {
					throw new Error(
						resJson.message || `Failed to create tournament. Status: ${res.status}`
					);
				}
				return { matchingId: resJson.roomMatchingId };
			});
		},
		[apiCall, authFetch, isAuthenticated]
	);

	// 3. トーナメントサイズを選択する
	const handleSelectSize = useCallback(
		(size: TournamentSize) => {
			setSelectedSize(size);
			handleCreateMatch(size);
		},
		[handleCreateMatch]
	);

	// 4. メイン画面に戻る
	const handleBackToMain = useCallback(() => {
		setTournamentPopupType("initial");
	}, []);

	return {
		tournamentPopupType,
		setTournamentPopupType,
		handleJoinMatch,
		handleCreateMatch,
		handleSelectSize,
		handleBackToMain,
		isLoading,
		error,
		resetError,
		showSizeSelection: tournamentPopupType === "sizeSelection",
	};
};
