import { useState, useEffect } from "react";
import { useGoogleAuth } from "../model/useGoogleAuth";
import { GoogleLoginPopup } from "./GoogleLoginPopup";
import { useNavigate } from "react-router-dom";

//　modelとuiを結びつけるコンテナコンポーネント
// useGoogleAuthを呼び出して、GoogleLoginPopupに渡す
type AuthByGoogleProps = {
	onClose?: () => void;
};

export function AuthByGoogle({ onClose }: AuthByGoogleProps) {
	const [open, setOpen] = useState(true);
	const { login } = useGoogleAuth();

	const navigate = useNavigate();
	const handleClose = () => {
		setOpen(false);
		navigate("/home");
	};

	// openがfalseになったら親に通知
	useEffect(() => {
		if (!open && onClose) {
			onClose();
		}
	}, [open, onClose]);
	const handleSuccess = async ({
		token,
		needsNickname,
	}: {
		token: string;
		needsNickname: boolean;
	}) => {
		// needsNicknameの未使用エラーの対処
		// console.log("[Container] handleSuccess called.", needsNickname);
		try {
			await login(token);
			// console.log("ニックネーム要否：", result.needsNickname);
			navigate("/home");
		} catch {
			handleClose();
		}
	};

	return open && <GoogleLoginPopup onClose={handleClose} onLoginSuccess={handleSuccess} />;
}
