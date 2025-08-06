import { useContext } from "react";
import { AuthContext } from "../../../app/index";
import type { AuthResult } from "./types";

const apiBaseURL = import.meta.env.VITE_API_BASE_URL as string;
// 呼び出し側はトークンを投げると結果が返ってくるだけになる
export function useGoogleAuth() {
    const auth = useContext(AuthContext);

    async function login(token:string): Promise<AuthResult> {
        console.log("[useGoogleAuth] sending to BE:");
        const authURL: URL = new URL("auth/google", apiBaseURL);
        const res = await fetch(authURL.toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
        });
        if (!res.ok) throw new Error('HTTP ${res.status}');
        const data: AuthResult = await res.json();
        auth.login();
        // AuthContextにもセット
        // nickname,user_id,auth_token
        // auth?.setUser(...);
        return data;
    }
    console.log("JWT get", )
    return { login };
}
