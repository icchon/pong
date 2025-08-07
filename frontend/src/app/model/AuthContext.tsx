import type { AuthContextType, Session } from "./types";
import {createContext, useState,useEffect } from "react";
import type { ReactNode } from "react";

// アプリ全体で誰がどんな認証状態か一元管理＆セッション管理をする
export const AuthContext = createContext<AuthContextType>({
    isAuthenticated: false,
    user: null,
    logout: async () => {},
    setSession: () => {},
    authFetch: async () => new Response(null, {status: 401})
});

type Props = { children: ReactNode };

export function APIAuthProvider({ children }: Props) {
    const [session, setSessionState] = useState<Session | null>(null);

    // コンテキストにセッションをセットする
    const setSession = (session: Session) => {
        setSessionState(session);
        console.log("access token set", session.accessToken);
    };
    // ログアウト
    const logout = async (): Promise<void> => {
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
    };

    // API呼び出し
    const authFetch = async (input: RequestInfo, init: RequestInit = {}) => {
        if (!session) {
            throw new Error("Not authenticated");
        }
        // ATをヘッダーにセット
        const makeRequest = (token: string) => 
            fetch(input, {
                ...init,
                headers:    {
                    ...(init.headers || {}),
                    Authorization: `Bearer ${token}`,
                },
                credentials: "include",
            });
            // 1回目
            let res = await makeRequest(session.accessToken);
            // ATが期限切れの場合RTを使って再取得
            if (res.status === 401) {
                const refreshRes = await fetch("/api/auth/refresh", {
                    method: "POST",
                    credentials: "include",
                });
                if (!refreshRes.ok) {
                    logout();
                    throw new Error("Session expired");
                }
                const { accessToken: newToken }: { accessToken: string } =
                    await refreshRes.json();
                
                // 新しいトークンでセッション状態のみ更新
                setSessionState({ ...session, accessToken: newToken });

                // 再リクエスト
                res = await makeRequest(newToken);
            }
            return res;
    };
    useEffect(() => {
        (async () => {
            try {
                const res = await fetch("/api/auth/refresh", {
                    method: "POST",
                    credentials: "include",
                });
                if (!res.ok)
                    return;
                const data: Session = await res.json();
                setSessionState(data);
            } catch {
                // 一旦ステイ
            }
        })();
    }, []);

    return (
        <AuthContext.Provider 
            value={{
                isAuthenticated: !!session,
                user: session?.user ??null,
                setSession,
                logout,
                authFetch,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
