import { useMfaSetup } from "../model/useMfaSetup";
import { useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app";

export function MfaSetup() {
	// 認証されていない場合はホームにリダイレクト
	const auth = useContext(AuthContext);
	const navigate = useNavigate();
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	
	const { qr, otpauth, code, enabled, loading, msg, setCode, start, verify } = useMfaSetup();

	return (
		<div className="max-w-md space-y-4">
			<h2 className="text-xl font-bold">二要素認証(TOTP)設定</h2>

			{/* ステップ1: セットアップ開始 */}
			<button
				className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
				onClick={start}
				disabled={loading}
			>
				{loading ? "通信中..." : "2FAを有効化(セットアップ開始)"}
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
						onChange={(error) => setCode(error.target.value)}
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
					✅
					2FAが有効になりました。以降、ニックネーム変更操作で6桁コードが必要になります。
				</div>
			)}
		</div>
	);
}
