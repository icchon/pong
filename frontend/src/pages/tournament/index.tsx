import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context";
import { TournamentLobby } from "../../features/tournament/TournamentLobby";
import { TournamentRender } from "../../features/tournament/TournamentRender";

const Tournament = () => {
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
	const tournamentRendering = () => {
		switch (renderingState) {
			case "lobby":
				return <TournamentLobby setRenderState={setRenderState} />;
			case "playing":
				return <TournamentRender />;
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
