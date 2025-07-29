import { useState } from "react"
import { useGoogleAuth } from "../model/useGoogleAuth"
import { GoogleLoginPopup } from "./GoogleLoginPopup"

//　modelとuiを結びつけるコンテナコンポーネント
// useGoogleAuthを呼び出して、GoogleLoginPopupに渡す
export function AuthByGoogle() {
    const [open, setOpen] = useState(true);
    const { login } = useGoogleAuth();

    const handleClose = () => setOpen(false);
    const handleSuccess = async ({ needsNickname }: { needsNickname: boolean }) => {
        try {
            const result = await login(window.sessionStorage.getItem("googleToken")!);
            // 必要に応じてニックネーム入力画面へ遷移？ポップ出す？
            console.log("ニックネーム要否：", result.needsNickname);
        } catch {
            handleClose();
        }
    };

    return (
        open && (
            <GoogleLoginPopup onClose={handleClose} onLoginSuccess={handleSuccess} />
        )
    );
}