import { useState, useEffect, useContext } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { TournamentLobby, TournamentRender } from "../../features/tournament-game/index";

const Tournament = () => {
	const navigate = useNavigate();
	const auth = useContext(AuthContext);
	const [searchParams] = useSearchParams();
	const [renderingState, setRenderState] = useState<"lobby" | "playing">("lobby");

	// URLからroomIdを取得
	const roomId = searchParams.get("roomId") || undefined;
	console.log("Tournament page loaded with roomId:", roomId);
	console.log("All URL search params:", Object.fromEntries(searchParams.entries()));

	// 認証されていない場合はホームにリダイレクト
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	// wsで受け取ったtypeに応じてレンダリング状態を更新
	const tournamentRendering = () => {
		switch (renderingState) {
			case "lobby":
				return <TournamentLobby setRenderState={setRenderState} roomId={roomId} />;
			case "playing":
				return <TournamentRender roomId={roomId} />;
			default:
				return null;
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			{tournamentRendering()}
		</div>
	);
};

export default Tournament;
