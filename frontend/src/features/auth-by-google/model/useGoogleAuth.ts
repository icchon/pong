import { useContext, useState } from "react";
import { AuthContext } from "../../../app/model/AuthContext";
import type { AuthResult } from "./types";

// 呼び出し側はトークンを投げると結果が返ってくるだけになる
export function useGoogleAuth() {
    // const auth = useContext(AuthContext);
    const { setSession } = useContext(AuthContext);

    async function login(token:string): Promise<AuthResult> {
        const res = await fetch("http://localhost:8080/api/auth/google", {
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
        console.log("[useGoogleAuth] about to setSession");
        setSession({
            accessToken: data.accessToken,
            user: data.user,
            friends: data.friends
        })
        console.log("session set");
        return data;//これはどこに返却してるんだ
    }
    return { login };
}
