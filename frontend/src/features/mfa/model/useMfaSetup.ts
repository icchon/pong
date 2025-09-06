import { useCallback, useContext, useState } from "react";
import { AuthContext } from "../../../app";
import { startMfaSetup, verifyMfaCode } from "./mfaApi";
import type { SetupStartResponse } from "./types";

const toMsg = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function useMfaSetup() {
	const { authFetch } = useContext(AuthContext);
	const [qr, setQr] = useState<string>("");
	const [otpauth, setOtpauth] = useState<string>(""); //デバック表示
	const [code, setCode] = useState("");
	const [enabled, setEnabled] = useState(false);
	const [loading, setLoading] = useState(false);
	const [msg, setMsg] = useState<string>("");

    const start = useCallback(async () => {
        setMsg("");
        setLoading(true);
        try {
            const data: SetupStartResponse = await startMfaSetup(authFetch);
            setQr(data.qrDataUrl);
            setOtpauth(data.otpauth);
            setMsg("AuthenticatorにQRを登録してください");
        } catch(error) {
            setMsg(`開始に失敗しました: ${toMsg(error)}`);
        } finally {
            setLoading(false);
        }
    }, [authFetch]);

    const verify = useCallback(async () => {
        setMsg("");
        setLoading(true);
        try {
            await verifyMfaCode(authFetch, code);
            setEnabled(true);
            setMsg("2FAが有効になりました");
        } catch (error) {
            setMsg(`検証に失敗しました: ${toMsg(error)}`)
        } finally {
            setLoading(false);
        }
    }, [authFetch,code]);

    return {
        qr,
        otpauth,
        code,
        enabled,
        loading,
        msg,
        setCode:(verify: string) =>setCode(verify.replace(/\D/g, "").slice(0,6)),
        start,
        verify,
    };
}