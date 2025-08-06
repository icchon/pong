import { useContext, useState } from "react";
import { AuthContext } from "../../../app/model/AuthContext";
import type { AuthResult } from "./types";

const apiBaseURL = import.meta.env.VITE_API_BASE_URL as string;
// 呼び出し側はトークンを投げると結果が返ってくるだけになる
export function useGoogleAuth() {
    // const auth = useContext(AuthContext);
    const { setSession } = useContext(AuthContext);

    async function login(token:string): Promise<AuthResult> {
        const authURL: URL = new URL("auth/google", apiBaseURL);
        const res = await fetch(authURL.toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ token }),
        });
        if (!res.ok) throw new Error('HTTP ${res.status}');
        const data: AuthResult = await res.json();
        console.log("response data", data);
        // AuthContextにもセット
        // nickname,user_id,auth_token
        // auth?.setUser(...);
        return data;
        console.log("[useGoogleAuth] about to setSession");
        setSession({
            accessToken: data.accessToken,
            user: data.user,
        })
        console.log("session set");
        return data;//これはどこに返却してるんだ
    }
    return { login };
}
