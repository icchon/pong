import React from "react";
import { AuthContext } from "../../../app/index";
import { Lobby } from "../../../shared/ui/Lobby";
import type { PlayersStatusData } from "../../../../../shared/types/room";

interface TournamentLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const TournamentLobby: React.FC<TournamentLobbyProps> = ({ setRenderState }) => {
	const auth = React.useContext(AuthContext);
	const handleStartGameClick = () => {
		// wsでゲーム開始の通知
		console.log("ゲーム開始ボタンがクリックされました");
		// 例: 親コンポーネントのレンダリング状態を更新
		setRenderState("playing"); // ここで適切な状態を渡してください
	};

	const playerList: PlayersStatusData = {
		players: [
			{ id: "1", name: "Player 1", ready: true },
			{ id: "2", name: "Player 2", ready: false },
            { id: "3", name: "Player 3", ready: true },
            { id: "4", name: "Player 4", ready: false },
            { id: "5", name: "Player 5", ready: true },
            { id: "6", name: "Player 6", ready: false },
            { id: "7", name: "Player 7", ready: true },
            { id: "", name: "", ready: false },
		]
	};

	return (
		<>
            <Lobby playersInfo={playerList} handleStartGameClick={handleStartGameClick} />
		</>
	);
};
