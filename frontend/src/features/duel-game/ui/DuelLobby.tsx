import React from "react";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";
import { useDuelLobby } from "../model/useDuelLobby";

interface DuelLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const DuelLobby: React.FC<DuelLobbyProps> = ({ setRenderState }) => {
	const auth = React.useContext(AuthContext);
	
	// WebSocketロジックをカスタムフックに委譲
	const { opponent } = useDuelLobby();
	
	const handleStartGameClick = () => {
		// wsでゲーム開始の通知
		console.log("ゲーム開始ボタンがクリックされました");
		// 例: 親コンポーネントのレンダリング状態を更新
		setRenderState("playing"); // ここで適切な状態を渡してください
	};

	return (
		<>
			<Title text="超越Pong" />
			<div className="bg-green-200 flex flex-col md:flex-row justify-center items-center h-full p-4">
				{/* 左側: 対戦カード */}
				<div className="flex-1 flex flex-col items-center justify-center p-4 rounded-lg shadow-lg m-2">
					<div className="text-center text-2xl">
						<p className="mb-2">{auth?.user?.name}</p>
						<p className="text-4xl font-extrabold">VS</p>
						<p className="mt-2">{opponent?.name || "待機中..."}</p>
					</div>
				</div>

				{/* 右側: ボール速度選択とゲーム開始ボタン */}
				<div className="flex-1 flex flex-col items-center justify-center p-4  m-2">
					<GameConfig />
					<button
						className="mt-8 px-8 py-4 bg-green-600 text-white text-xl font-bold rounded-lg shadow-md hover:bg-green-700 transition duration-300"
						onClick={handleStartGameClick}
					>
						ゲーム開始
					</button>
				</div>
			</div>
		</>
	);
};
