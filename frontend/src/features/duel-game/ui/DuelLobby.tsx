import React, { useState, useEffect, useCallback } from "react";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";
import { useWebSocket } from "../../../shared/ws/model/useWebSocket";

interface DuelLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const DuelLobby: React.FC<DuelLobbyProps> = ({ setRenderState }) => {
	const auth = React.useContext(AuthContext);
	const [players, setPlayers] = useState<Array<{ id: string; name: string }>>([]);
	
	// room.statusメッセージを受信
	const handleRoomStatus = useCallback((data: any) => {
		console.log("DuelLobby: room.status received:", data);
		if (data.players) {
			setPlayers(data.players);
		}
	}, []);
	
	// WebSocket接続状態を取得（接続確認のため保持）
	useWebSocket();

	useEffect(() => {
		// Check for buffered room.status message on mount
		const buffer = (window as any).roomStatusBuffer;
		if (buffer?.latest) {
			console.log("DuelLobby: Processing buffered room.status:", buffer.latest);
			handleRoomStatus(buffer.latest);
			// Clear buffer after processing
			buffer.latest = null;
		}
		
		// Listen for real-time room.status messages
		const handleBufferedMessage = (event: CustomEvent) => {
			console.log("DuelLobby: Real-time room.status received:", event.detail);
			handleRoomStatus(event.detail);
		};
		
		window.addEventListener('room.status.buffered', handleBufferedMessage as EventListener);
		
		return () => {
			window.removeEventListener('room.status.buffered', handleBufferedMessage as EventListener);
		};
	}, [handleRoomStatus]);

	const handleStartGameClick = () => {
		// wsでゲーム開始の通知
		console.log("ゲーム開始ボタンがクリックされました");
		// 例: 親コンポーネントのレンダリング状態を更新
		setRenderState("playing"); // ここで適切な状態を渡してください
	};

	// 対戦相手を取得（自分以外のプレイヤー）
	const opponent = players.find(player => player.id !== auth?.user?.user_id?.toString());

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
