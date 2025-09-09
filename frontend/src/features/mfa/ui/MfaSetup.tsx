import { useMfaSetup } from "../model/useMfaSetup";
import { useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../../app";
import { Title } from "../../../shared/ui/Title";
import { Button } from "../../../shared/ui/Button";
import { TextInput } from "../../../shared/ui/TextInput";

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
		<div className="flex flex-col justify-center items-center h-screen p-8">
			<div className="max-w-md space-y-6 bg-[var(--background)] border border-[var(--primary)] p-8 rounded-lg">
				<Title text="2FA SETUP" variant="secondary" />

				{/* ステップ1: セットアップ開始 */}
				<Button
					text={loading ? "CONNECTING..." : "ENABLE 2FA"}
					onClick={start}
					disabled={loading}
				/>

				{/* QR と手動入力情報 */}
				{qr && (
					<div className="space-y-4 border border-[var(--secondary)] rounded-lg p-4">
						<div className="text-sm text-[var(--primary)] orbitron-400">
							Scan the QR code below with your Authenticator app.
						</div>
						<div className="flex justify-center">
							<img
								src={qr}
								alt="TOTP QR"
								className="border-2 border-[var(--primary)] rounded-lg"
							/>
						</div>
						<details>
							<summary className="cursor-pointer text-sm text-[var(--secondary)] orbitron-400 hover:text-[var(--primary)]">
								Show OTPAuth URL (Debug)
							</summary>
							<div className="text-xs break-all text-[var(--primary)] opacity-70 mt-2 p-2 bg-[var(--buttonHover)] rounded">
								{otpauth}
							</div>
						</details>
					</div>
				)}

				{/* ステップ2: 6桁コードの検証 */}
				{qr && (
					<div className="space-y-4">
						<label className="block text-sm text-[var(--secondary)] font-bold orbitron-500">
							6-DIGIT CODE
						</label>
						<TextInput
							value={code}
							onChange={(e) => setCode(e.target.value)}
							placeholder="123456"
							disabled={loading}
						/>
						<Button
							text="VERIFY & ACTIVATE"
							onClick={verify}
							disabled={loading || code.length !== 6}
						/>
					</div>
				)}

				{/* 結果・メッセージ */}
				{!!msg && (
					<div className="text-sm text-[var(--primary)] orbitron-400 p-3 bg-[var(--buttonHover)] rounded border border-[var(--secondary)]">
						{msg}
					</div>
				)}

				{enabled && (
					<div className="text-[var(--secondary)] text-sm orbitron-400 p-4 bg-[var(--background)] border border-[var(--secondary)] rounded-lg">
						<div className="flex items-center gap-2">
							<span className="text-[var(--primary)]">✅</span>
							<span>
								2FA is now enabled. You will need the 6-digit code for future
								operations.
							</span>
						</div>
					</div>
				)}

				<div className="flex justify-center">
					<Button
						text="← BACK TO MAIN"
						onClick={() => navigate("/home")}
						variant="secondary"
					/>
				</div>
			</div>
		</div>
	);
}
