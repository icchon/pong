import { useCallback, useContext, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthContext } from "../../../app";
import { startMfaSetup, verifyMfaSetup, verifyMfaCode } from "./mfaApi";
import { MfaError, type SetupStartResponse } from "./types";

const toMsg = (error: unknown) => (error instanceof Error ? error.message : String(error));
type Mode = "setup" | "verify";

export function useMfaSetup() {
	const { authFetch } = useContext(AuthContext);
	const [qr, setQr] = useState<string>("");
	const [otpauth, setOtpauth] = useState<string>(""); //デバック表示
	const [code, setCode] = useState("");
	const [enabled, setEnabled] = useState(false);
	const [loading, setLoading] = useState(false);
	const [msg, setMsg] = useState<string>("");
	const [mode, setMode] = useState<Mode>("setup");
	const [mfaToken, setMfaToken] = useState<string | null>(null); // 結果保持

	const start = useCallback(async () => {
		setMsg("");
		setLoading(true);
		try {
			const data: SetupStartResponse = await startMfaSetup(authFetch);
			setQr(data.qrDataUrl);
			setOtpauth(data.otpauth);
			setMsg("AuthenticatorにQRを登録してください");
		} catch (error) {
			if (error instanceof MfaError && error.status === 409) {
				//ここだけtoMsgにできない？？
				setQr("");
				setOtpauth("");
				setMode("verify");
				setMsg("2FAはすでに有効です。6桁コードを入力してください。");
			} else {
				setMsg(`開始に失敗しました: ${toMsg(error)}`);
			}
		} finally {
			setLoading(false);
		}
	}, [authFetch]);

	// セットアップ検証(/api/mfa/setup/verify)
	const verify = useCallback(async () => {
		setMsg("");
		setLoading(true);
		try {
			await verifyMfaSetup(authFetch, code);
			setEnabled(true);
			setMsg("2FAが有効になりました。6桁コードを入力してください。");
		} catch (error) {
			setMsg(`検証に失敗しました: ${toMsg(error)}`);
		} finally {
			setLoading(false);
		}
	}, [authFetch, code]);

	const verifyForPurpose = useCallback(
		async (purpose: string) => {
			setMsg("");
			setLoading(true);
			try {
				const { mfaToken, expiresIn } = await verifyMfaCode(authFetch, code, purpose);
				setMfaToken(mfaToken);
				setMsg(
					`認証OK。mfaToken を取得しました（有効 ${Math.floor(expiresIn / 60)} 分弱）`
				);
			} catch (error) {
				setMsg(
					`認証に失敗しました: ${error instanceof Error ? error.message : String(error)}`
				);
			} finally {
				setLoading(false);
			}
		},
		[authFetch, code]
	);

	return {
		mode,
		qr,
		otpauth,
		code,
		enabled,
		loading,
		msg,
		mfaToken,
		setCode: (verify: string) => setCode(verify.replace(/\D/g, "").slice(0, 6)),
		start,
		verify,
		verifyForPurpose,
	};
}

// import { useCallback, useContext, useState } from "react";
// import { AuthContext } from "../../../app";
// import { startMfaSetup, verifyMfaSetup, verifyMfaCode } from "./mfaApi";
// import { MfaError, type SetupStartResponse } from "./types";

// const toMsg = (error: unknown) => (error instanceof Error ? error.message : String(error));
// // features/mfa/model/useMfaSetup.ts
// type Mode = "idle" | "setup" | "verify";

// export function useMfaSetup() {
//   const { authFetch } = useContext(AuthContext);
//   const [mode, setMode] = useState<Mode>("idle");
//   const [qr, setQr] = useState("");
//   const [otpauth, setOtpauth] = useState("");
//   const [code, setCodeState] = useState("");
//   const [enabled, setEnabled] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [msg, setMsg] = useState("");
//   const [mfaToken, setMfaToken] = useState<string | null>(null);

//   const setCode = (v: string) => setCodeState(v.replace(/\D/g, "").slice(0, 6));

//   const start = useCallback(async () => {
//     setMsg("");
//     setLoading(true);
//     try {
//       const data = await startMfaSetup(authFetch);
//       setQr(data.qrDataUrl);
//       setOtpauth(data.otpauth);
//       setMode("setup");
//       setMsg("AuthenticatorにQRを登録してください");
//     } catch (e) {
//       setMsg(`開始に失敗しました: ${toMsg(e)}`);
//     } finally {
//       setLoading(false);
//     }
//   }, [authFetch]);

//   const verify = useCallback(async () => {
//     setMsg("");
//     setLoading(true);
//     try {
//       await verifyMfaSetup(authFetch, code);
//       setEnabled(true);
//       setMsg("2FAが有効になりました");
//     } catch (e) {
//       setMsg(`検証に失敗しました: ${toMsg(e)}`);
//     } finally {
//       setLoading(false);
//     }
//   }, [authFetch, code]);

//   const verifyForPurpose = useCallback(
//     async (purpose: string) => {
//       setMsg("");
//       setLoading(true);
//       try {
//         // /api/mfa/verify に code と purpose を投げて mfaToken を受け取る実装に合わせる
//         const res = await authFetch("/api/mfa/verify", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({ code, purpose }),
//         });
//         if (!res.ok) {
//           const body = await res.json().catch(() => ({}));
//           throw new Error(body?.error || `HTTP ${res.status}`);
//         }
//         const data = await res.json() as { mfaToken: string; expiresIn: number };
//         setMfaToken(data.mfaToken);
//         setMsg("認証に成功しました。続けてニックネームを変更できます。");
//       } catch (e) {
//         setMsg(`認証に失敗しました: ${toMsg(e)}`);
//       } finally {
//         setLoading(false);
//       }
//     },
//     [authFetch, code]
//   );

//   return {
//     mode, setMode,
//     qr, otpauth,
//     code, setCode,
//     enabled, loading, msg,
//     start, verify, verifyForPurpose, mfaToken
//   };
// }
