import type { AuthContextType, Session, User } from "./types";
import { createContext, useState, useEffect, useMemo, useCallback, useContext } from "react";
import type { ReactNode } from "react";

// アプリ全体で誰がどんな認証状態か一元管理＆セッション管理をする
export const AuthContext = createContext<AuthContextType>({
	isAuthenticated: false,
	// AuthContextでuserを管理したくないので参照しない
	user: null,
	accessToken: null,
	isInitialized: false,
	logout: async () => {},
	setSession: () => {},
	authFetch: async () => new Response(null, { status: 401 }),
});

type Props = { children: ReactNode };

export function APIAuthProvider({ children }: Props) {
	const [sessionState, setSessionState] = useState<Session | null>(null);
	const [isInitialized, setIsInitialized] = useState(false);

	// コンテキストにセッションをセットする
	const setSession = useCallback((session: Session) => {
		setSessionState(session);
		// console.log("access token set", session?.accessToken);
	}, []);

	// ログアウト
	const logout = useCallback(async (): Promise<void> => {
		try {
			await fetch("/api/auth/logout", {
				method: "POST",
				credentials: "include",
			});
		} catch {
			// 失敗してもクライアント側の情報はクリア
		} finally {
			// （BE側で/auth/logoutを呼んでCookieを消す）
			setSessionState(null);
		}
	}, []);

	// API呼び出し
	const authFetch = useCallback(
		async (input: RequestInfo, init: RequestInit = {}) => {
			if (!sessionState) {
				throw new Error("Not authenticated");
			}
			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), 10000);

			// ATをヘッダーにセット
			const makeRequest = (token: string) =>
				fetch(input, {
					...init,
					headers: {
						...(init.headers || {}),
						Authorization: `Bearer ${token}`,
					},
					credentials: "include",
					signal: controller.signal,
				});
			// 1回目
			let res = await makeRequest(sessionState.accessToken);
			clearTimeout(timeoutId);

			// ATが期限切れの場合RTを使って再取得
			if (res.status === 401) {
				const refreshController = new AbortController();
				const refreshTimeoutId = setTimeout(() => refreshController.abort(), 10000);
				const refreshRes = await fetch("/api/auth/refresh", {
					method: "POST",
					credentials: "include",
					signal: refreshController.signal,
				});
				clearTimeout(refreshTimeoutId);

				if (!refreshRes.ok) {
					// console.error("Refresh token failed or expired. Logging out.");
					logout();
					throw new Error("Session expired");
				}
				const {
					accessToken: newToken,
					user: newUser,
				}: { accessToken: string; user: User } = await refreshRes.json();

				// 新しいトークンでセッション状態のみ更新
				setSessionState((current) =>
					current ? { ...current, accessToken: newToken, user: newUser } : null
				);

				// 再リクエスト
				res = await makeRequest(newToken);
			}
			return res;
		},
		[sessionState, logout]
	);

	useEffect(() => {
		(async () => {
			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), 10000);
			try {
				const res = await fetch("/api/auth/refresh", {
					method: "POST",
					credentials: "include",
					signal: controller.signal,
				});
				clearTimeout(timeoutId);
				if (res.ok) {
					const data: Session = await res.json();
					setSessionState(data);
				}
			} catch (e) {
				clearTimeout(timeoutId);
				if (e instanceof DOMException && e.name === "AbortError") {
					// console.warn("Initial refresh request timed out.");
				} else {
					// console.error("Error during initial refresh:", e);
				}
			} finally {
				// 認証確認が完了（成功でも失敗でも）
				setIsInitialized(true);
			}
		})();
	}, []);

	const value = useMemo(
		() => ({
			isAuthenticated: !!sessionState,
			user: sessionState?.user ?? null,
			accessToken: sessionState?.accessToken ?? null,
			isInitialized,
			setSession,
			logout,
			authFetch,
		}),
		[sessionState, isInitialized, setSession, logout, authFetch]
	);

	useEffect(() => {
		// console.log(
		// 	"AuthContext value updated. isAuthenticated:",
		// 	value.isAuthenticated,
		// 	"user:",
		// 	value.user
		// );
	}, [value]);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
	return useContext(AuthContext);
};
