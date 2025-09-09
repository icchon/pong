import React from "react";
import { useNavigate } from "react-router-dom";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";
import { Button } from "../../../shared/ui/Button";
import { useWebSocket } from "../../../shared/ws";

interface TournamentLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const TournamentLobby: React.FC<TournamentLobbyProps> = ({ setRenderState }) => {
	const auth = React.useContext(AuthContext);
	const navigate = useNavigate();
	const { send } = useWebSocket();

	const handleReadyClick = () => {
		console.log("Ready button clicked");
		// Tournament Lobby doesn't have roomId prop, need to get it from somewhere
		// For now, assuming it's available in the URL state or context
		// For demonstration, I'll use a placeholder roomId
		const roomId = 1; // Placeholder, replace with actual roomId
		if (auth?.user?.user_id && roomId) {
			send({
				type: "game.ready",
				data: { roomId: roomId, userId: auth.user.user_id },
			});
		}
	};

	// wsで受け取ったプレイヤーリストを表示する関数
	const playerList = () => {
		const players = Array.from({ length: 8 }, (_, i) => {
			// 最初のプレイヤーはログインユーザーのニックネーム、それ以外は空欄
			const dummyUsers = ["いっちょん", "ゆった", "きたごうです", "oshuhei", "シュッ"];
			const nickname = i === 0 ? auth?.user?.name : dummyUsers[i - 1] || "";

			return (
				<div
					className="player-item bg-[var(--background)] border border-[var(--primary)] m-2 p-3 rounded"
					key={i}
				>
					<input type="text" value={nickname} readOnly />
				</div>
			);
		});
		return <>{players}</>;
	};

	return (
		<>
			<Title text="TOURNAMENT PONG" />
			<div className="bg-[var(--background)] border border-[var(--primary)] rounded-lg flex flex-col md:flex-row justify-center items-center h-full p-4">
				{/* 左側: 対戦カード */}
				<div className="flex-1 flex flex-col items-center justify-center p-4 rounded-lg shadow-lg m-2">
					{playerList()}
				</div>

				{/* 右側: ボール速度選択とゲーム開始ボタン */}
				<div className="flex-1 flex flex-col items-center justify-center p-4  m-2">
					<GameConfig />
					<button
						className="mt-8 px-8 py-4 bg-[var(--primary)] text-[var(--background)] text-xl font-bold rounded-lg shadow-md hover:bg-[var(--buttonHover)] hover:text-[var(--secondary)] transition duration-300"
						onClick={handleReadyClick}
					>
						Ready
					</button>
					<Button text="Leave Tournament" onClick={() => navigate("/home")} />
				</div>
			</div>
		</>
	);
};
