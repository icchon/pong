import { useContext } from "react";
import { AuthContext } from "../../../app/index";
import type { AuthResult } from "./types";

// 呼び出し側はトークンを投げると結果が返ってくるだけになる
export function useGoogleAuth() {
    const auth = useContext(AuthContext);

    async function login(token:string): Promise<AuthResult> {
        const res = await fetch("http://localhost:3100/auth/google", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringfy({ token }),
        });
        if (!res.ok) throw new Error('HTTP ${res.status}');
        const data: AuthResult = await res.json();

        // 必要であればAuthContextにもセット
        // auth?.setUser(...);
        return data;
    }
    return { login };
}
