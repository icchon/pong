import type { ReactNode } from "react";
import { useState } from "react";
import { AuthContext } from "../model/AuthContext";
import type { User, Friend } from "../model/types";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [friends, setFriends] = useState<Friend[]>([]);

    const login = () => {
        // google OAuthの実装
        setIsAuthenticated(true);
        // 実際にはOAuthのレスポンスからemailを取得し、dbに追加、idを振り分ける
        // この部分に処理は含めない

        // 仮のユーザーデータ
        console.log(user?.nickname);
        setUser({ id: 1, nickname: "hi", email: "test@example.com", statsUrl: "" });
        // 仮のフレンドリスト
        setFriends([
            { id: 2, nickname: "いっちょん", statsUrl: "" },
            { id: 3, nickname: "湯っちょむ", statsUrl: "" }, 
            { id: 4, nickname: "きたごウ", statsUrl: "" },
            { id: 5, nickname: "oshuhei", statsUrl: "" },
            { id: 6, nickname: "シュッ", statsUrl: "" },
            { id: 7, nickname: "タイミーさん", statsUrl: "" },
        ]);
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
