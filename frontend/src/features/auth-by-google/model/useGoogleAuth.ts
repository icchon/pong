import { useContext } from "react";
import { AuthContext } from "../../../app/model/AuthContext";
import type { AuthResult } from "./types";

// 呼び出し側はGoogle認証トークンを投げるとATが返ってくるだけになる
export function useGoogleAuth() {
	const { setSession } = useContext(AuthContext);

	async function login(token: string): Promise<AuthResult> {
		const res = await fetch("/api/auth/google", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			credentials: "include",
			body: JSON.stringify({ token }),
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const data: AuthResult = await res.json();
		// console.log("Data received from /api/auth/google:", data);

		// AuthContextにもセット
		setSession({
			accessToken: data.accessToken,
			user: data.user,
		});
		// console.log("session set");
		return data;
	}
	return { login };
}
