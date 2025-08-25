import { useState, useContext } from "react";
import { AuthContext } from "../../../app";

type SetupStartResponse = {
    otpauth: string;
    qrDataUrl: string;
};

export function MfaSetup() {
    const { authFetch } = useContext(AuthContext);
    const [qr, setQr] = useState<string>("");
    const [otpauth, setOtpauth] = useState<string>("");//デバック表示
    const [code, setCode] = useState("");
    const [enabled, setEnabled] = useState(false);
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState<string>("");

    const start = async () => {
        setMsg("");
        setLoading(true);
        try {
            const res = await authFetch("/api/mfa/setup/start", { method: "POST"});
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
                const data: SetupStartResponse = await res.json();
                setQr(data.qrDataUrl);
                setOtpauth(data.otpauth);
                setMsg("AuthenticatorにQRを登録してください");
        } catch (error: any) {
            setMsg(`開始に失敗しました: ${error.message ?? error}`);
        } finally {
            setLoading(false);
        }
    };

    const verify = async () => {
        setMsg("");
        setLoading(true);
        try {
            const res = await authFetch("/api/mfa/setup/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json"},
                body: JSON.stringify({ code }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                console.log("[MFA verify] server error body:", body);
                throw new Error(body?.error ||  `HTTP ${res.status}`);
            }
            setEnabled(true);
            setMsg("2FAが有効になりました");
        } catch (error: any) {
            setMsg(`検証に失敗しました: ${error.message ?? error}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md space-y-4">
            <h2 className="text-xl font-bold">二要素認証(TOTP)設定</h2>
            {/* ステップ1: セットアップ開始 */}
            <button
                className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
                onClick={start}
                disabled={loading}
            >
                {loading ? "通信中..." : "2FA を有効化 (セットアップ開始)"}
            </button>
      {/* QR と手動入力情報 */}
      {qr && (
        <div className="space-y-2 border rounded p-3">
          <div className="text-sm text-gray-600">
            Authenticatorアプリで下のQRをスキャンしてください。
          </div>
          <img src={qr} alt="TOTP QR" className="border rounded" />
          <details>
            <summary className="cursor-pointer text-sm text-gray-600">
              otpauth URL(デバッグ用)
            </summary>
            <div className="text-xs break-all">{otpauth}</div>
          </details>
        </div>
      )}

      {/* ステップ2: 6桁コードの検証 */}
      {qr && (
        <div className="space-y-2">
          <label className="block text-sm">6桁コード</label>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="border rounded p-2 w-full"
            placeholder="123456"
          />
          <button
            className="px-4 py-2 rounded bg-green-600 text-white disabled:opacity-50"
            onClick={verify}
            disabled={loading || code.length !== 6}
          >
            検証して有効化
          </button>
        </div>
      )}

      {/* 結果・メッセージ */}
      {!!msg && <div className="text-sm">{msg}</div>}
      {enabled && (
        <div className="text-green-700 text-sm">
          ✅ 2FAが有効になりました。以降、ニックネーム変更操作で6桁コードが必要になります。
        </div>
      )}

        </div> 
    );
}