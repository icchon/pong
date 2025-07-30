export { useGoogleAuth } from "./model/useGoogleAuth";
export type { AuthResult } from "./model/types";
export { AuthByGoogle } from "./ui/AuthByGoogleContainer";
export { GoogleLoginPopup } from "./ui/GoogleLoginPopup";

// import { useEffect, useContext } from "react";
// import { Popup } from "../../shared/ui/Popup";
// const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
// import { AuthContext } from "../../app/index";


// type GoogleLoginPopupProps = {
// 	onClose: () => void;
// 	// onLoginSuccess: () => void;//認証が成功した場合の処理をここに書く
// 	onLoginSuccess: (opts: { needsNickname: boolean }) => void;
// };

// export function GoogleLoginPopup({
// 	onClose,
// 	onLoginSuccess,
// }: GoogleLoginPopupProps) {
//     const auth = useContext(AuthContext);
// 	const handleCredentialResponse = (response: any) => {
// 		// console.log("JWT:", response.credential);
// 		// サーバーにJWTを送る
// 		fetch("http://localhost:3100/auth/google", {
// 			method: "POST",
// 			headers: {
// 				"Content-Type": "application/json",
// 			},
// 			body: JSON.stringify({ token: response.credential }),
// 		})
// 			.then((res) => {
// 				if (!res.ok) throw new Error(`HTTP ${res.status}`);
// 				return res.json();
// 			})
// 			.then((data) => {
// 				console.log("認証が成功した", data);
//                 auth?.user

// 				// サーバーは { needsNickname: true/false } を返す想定
// 				onLoginSuccess({ needsNickname: data.needsNickname });
// 			})
// 			.catch((err) => {
// 				console.error("サーバー送信エラー", err);
// 				// エラー時は閉じる or 別処理
// 				onClose();
// 			});	
// 		// onLoginSuccess();
// 	};

// 	useEffect(() => {
// 		const interval = setInterval(() => {
// 			if (window.google) {
// 				clearInterval(interval);

// 				window.google.accounts.id.initialize({
// 					client_id:
// 						clientId,
// 					callback: handleCredentialResponse,
// 				});

// 				window.google.accounts.id.renderButton(
// 					document.getElementById("google-login-button")!,
// 					{ theme: "outline", size: "large" }
// 				);
// 			}
// 		}, 100);

// 		return () => clearInterval(interval);
// 	}, []);

// 	return (
// 		<Popup
// 			title="Google Login"
// 			message="オンライン対戦を始めるにはログインが必要です。"
// 			onClose={onClose}
// 		>
// 			<div id="google-login-button"></div>
// 		</Popup>
// 	);
// }

