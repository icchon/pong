import { useEffect } from "react";
import { Popup } from "../../components/organisms/Popup";

type GoogleLoginPopupProps = {
	onClose: () => void;
	onLoginSuccess: () => void;//認証が成功した場合の処理をここに書く
};

export function GoogleLoginPopup({
	onClose,
	onLoginSuccess,
}: GoogleLoginPopupProps) {
	const handleCredentialResponse = (response: any) => {
		console.log("JWT:", response.credential);
		// サーバー送信処理(バリデーション含む)を書く
		// デコードして表示はいらない
		onLoginSuccess();
	};

	useEffect(() => {
		const interval = setInterval(() => {
			if (window.google) {
				clearInterval(interval);

				window.google.accounts.id.initialize({
					client_id:
						"863504859834-8m56edm2hp610escrt456aij42uqpbct.apps.googleusercontent.com",
					callback: handleCredentialResponse,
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
		<Popup
			title="Google Login"
			message="オンライン対戦を始めるにはログインが必要です。"
			onClose={onClose}
		>
			<div id="google-login-button"></div>
		</Popup>
	);
}

