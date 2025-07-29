import { useEffect } from "react";
import { Popup } from "../../../shared/ui/Popup";

type Props = {
    onClose: () => void;
    onLoginSuccess: (opts: { needsNickname: boolean }) => void;
};

export function GoogleLoginPopup({ onClose, onLoginSuccess }: Props) {
    useEffect(() => {
        const interval = setInterval(() => {
            if (window.google) {
                clearInterval(interval);
                window.google.accounts.id.initialize({
                    client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
                    callback: (response: any) => {
                        onLoginSuccess({ needsNickname: false/*仮*/});
                    },
                });
            window.google.accounts.id.renderButton(
                document.getElementById("google-login-button")!,
                { theme: "outline", size: "large" }
            );
            }
        }, 100);
        return () => clearInterval(interval);
    }, []);

    return (
        <Popup title="Google Login" message="ログインしてください" onClose={onClose}>
            <div id="google-login-button" />
        </Popup>
    );
}