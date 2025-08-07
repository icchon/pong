import { useEffect } from "react";
import { Popup } from "../../../shared/ui/Popup";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;


type Props = {
    onClose: () => void;
    onLoginSuccess: (opts: { token: string; needsNickname: boolean }) => void;
};

export function GoogleLoginPopup({ onClose, onLoginSuccess }: Props) {
    useEffect(() => {
        const interval = setInterval(() => {
            if (window.google) {
                clearInterval(interval);
                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: (response: any) => {
                        // console.log("[GSI] credential:", response.credential);
                        onLoginSuccess({ 
                            token: response.credential,
                            needsNickname: false/*仮*/});
                    },
                });
                window.google.accounts.id.renderButton(
                document.getElementById("google-login-button")!,
                { type: "standard", theme: "outline", size: "large" }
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