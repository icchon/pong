import React from "react";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";
import { Lobby } from "../../../shared/ui/Lobby";

interface DuelLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const DuelLobby: React.FC<DuelLobbyProps> = ({ setRenderState }) => {
	const auth = React.useContext(AuthContext);
	const handleStartGameClick = () => {
		// wsでゲーム開始の通知
		console.log("ゲーム開始ボタンがクリックされました");
		// 例: 親コンポーネントのレンダリング状態を更新
		setRenderState("playing"); // ここで適切な状態を渡してください
	};

    const playerList = {
        players: [
            { id: "1", name: auth?.user?.name || "Player 1", ready: true },
            { id: "2", name: "sample", ready: false },
        ]
    };

	return (
		<>
            <Lobby playersInfo={playerList} handleStartGameClick={handleStartGameClick} />
		</>
	);
};
