import { useState } from "react"
import { useGoogleAuth } from "../model/useGoogleAuth"
import { GoogleLoginPopup } from "./GoogleLoginPopup"
import { useNavigate } from "react-router-dom"

//　modelとuiを結びつけるコンテナコンポーネント
// useGoogleAuthを呼び出して、GoogleLoginPopupに渡す
export function AuthByGoogle() {
    console.log("[Container] AuthByGoogle render");
    const [open, setOpen] = useState(true);
    const { login } = useGoogleAuth();

    const navigate = useNavigate();
    const handleClose = () => setOpen(false);
    const handleSuccess = async ({ token, needsNickname }: { token: string,needsNickname: boolean }) => {
        // needsNicknameの未使用エラーの対処
        console.log("[Container] handleSuccess called.", needsNickname);
        console.log("Token received:", token);
        try {
            console.log("Got Google token, calling BE:");
            const result = await login(token);
            console.log("ニックネーム要否：", result.needsNickname);
            navigate("/home");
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