import { useMfaSetup } from "../model/useMfaSetup";
import { useContext, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../../app";
import { Title } from "../../../shared/ui/Title";
import { Button } from "../../../shared/ui/Button";
import { TextInput } from "../../../shared/ui/TextInput";

export function MfaSetup() {
	// 認証されていない場合はホームにリダイレクト
	const auth = useContext(AuthContext);
	const navigate = useNavigate();
	const [hideGuides, setHideGuides] = useState(false);
	const [showEnable, setShowEnable] = useState(true);
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	const {
		qr,
		otpauth,
		code,
		enabled,
		loading,
		msg,
		setCode,
		start,
		verify,
		verifyForPurpose,
		mfaToken,
	} = useMfaSetup();

	useEffect(() => {
		if (mfaToken) {
			navigate("/settings/nickname", {
				state: {
					mfaToken,
					msg: "認証OK。mfaTokenを取得しました(有効5分弱)",
				},
			});
		}
	}, [mfaToken, navigate]);

	const handleStart = () => {
		setHideGuides(true);
		setShowEnable(false);
		start();
	};

	const [searchParams] = useSearchParams();
	const forceVerify = searchParams.get("mode") === "verify";

	useEffect(() => {
		if (enabled) {
			setCode("");
			navigate("/settings/security?mode=verify", { replace: true });
		}
	}, [enabled, navigate]);

	return (
		<div className="flex flex-col justify-center items-center h-screen p-8">
			<div className="max-w-md space-y-6 bg-[var(--background)] border border-[var(--primary)] p-8 rounded-lg">
				<div className="text-center">
					<Title text="二要素認証" variant="secondary" />
				</div>

				{!hideGuides && !forceVerify && (
					<div className="text-center text-xs text-[var(--secondary)] orbitron-400">
						セットアップがまだの方はこちらクリック
					</div>
				)}

				{/* ステップ1: セットアップ開始 */}
				{showEnable && !forceVerify && (
					<div className="flex justify-center">
						<Button
							text={loading ? "CONNECTING..." : "ENABLE 2FA"}
							onClick={handleStart}
							disabled={loading}
						/>
					</div>
				)}

				{/* QR と手動入力情報 */}
				{qr && !forceVerify && (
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

				{!hideGuides && !forceVerify && (
					<div className="text-center text-xs text-[var(--secondary)] orbitron-400">
						すでにセットアップしている方は６桁コードを入力
					</div>
				)}

				{/* ステップ2: 6桁コードの検証 */}
				<div className="space-y-4">
					<label className="block text-center text-sm text-[var(--secondary)] font-bold orbitron-500">
						6-DIGIT CODE
					</label>
					<TextInput
						value={code}
						onChange={(e) => setCode(e.target.value)}
						placeholder="123456"
						disabled={loading}
					/>
					<div className="flex justify-center">
						<Button
							text={qr && !forceVerify ? "VERIFY & ACTIVATE" : "VERIFY CODE"}
							onClick={
								qr && !forceVerify
									? verify
									: () => verifyForPurpose("nickname_change")
							}
							disabled={loading || code.length !== 6}
						/>
					</div>
				</div>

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
						text="HOME"
						onClick={() => navigate("/home")}
						variant="secondary"
						className="w-64"
					/>
				</div>
			</div>
		</div>
	);
}
