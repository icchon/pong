import type { ReactNode } from "react";
import { useState } from "react";
import { AuthContext } from "./AuthContext";
import type { User, Friend } from "./types";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [friends, setFriends] = useState<Friend[]>([]);

    const login = () => {
        // google OAuthの実装
        setIsAuthenticated(true);
        // 実際にはOAuthのレスポンスからemailを取得し、dbに追加、idを振り分ける
        // 仮のユーザーデータ
        setUser({ id: 1, nickname: "", email: "test@example.com", statsUrl: "" });
    };

    const logout = () => {
        setIsAuthenticated(false);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, user, friends, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
