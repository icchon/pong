import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context";
import { DuelLobby } from "../components/rooms/DuelLobby";
import { DuelRender } from "../components/rooms/DuelRender";

const Duel = () => {
	const navigate = useNavigate();
	const auth = useContext(AuthContext);
	const [renderingState, setRenderState] = useState<"lobby" | "playing">(
		"lobby",
	);

	// 認証されていない場合はホームにリダイレクト
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	// wsで受け取ったtypeに応じてレンダリング状態を更新
	const duelRendering = () => {
		switch (renderingState) {
			case "lobby":
				return <DuelLobby setRenderState={setRenderState} />;
			case "playing":
				return <DuelRender />;
			default:
				return null;
		}
	};
	return (
		<div className="flex flex-col justify-center items-center h-screen">
			{duelRendering()}
		</div>
	);
};

export default Duel;
