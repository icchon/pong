import React from "react";
import { useNavigate } from "react-router-dom";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";
import { useDuelLobby } from "../model/useDuelLobby";
import { Button } from "../../../shared/ui/Button";
import { NameDisplay } from "../../../entities/user/ui/NameDisplay";
import type { ClientMessage } from "../../../../../shared/types/events";

interface DuelLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void;
	roomId?: string;
	isRandom?: boolean;
	send: (message: ClientMessage) => boolean;
	disconnect: () => void;
}

export const DuelLobby: React.FC<DuelLobbyProps> = ({
	setRenderState,
	roomId,
	isRandom,
	send,
	disconnect,
}) => {
	const auth = React.useContext(AuthContext);
	const navigate = useNavigate();

	// WebSocketロジックをカスタムフックに委譲
	const { opponent, currentUser, ownerId, isRandom: roomIsRandom, gameSettings } = useDuelLobby();
	// WebSocket接続は親コンポーネント（Duel Page）で管理されるため削除

	const handleReadyClick = () => {
		console.log("Ready button clicked");
		console.log("DEBUG: userId =", auth?.user?.user_id, ", roomId =", roomId);
		if (auth?.user?.user_id && roomId) {
			const sent = send({
				type: "game.ready",
				data: {},
			});
			console.log("DEBUG: Message sent status:", sent);
		} else {
			console.warn("Cannot send ready message: userId or roomId is missing.");
			console.warn("DEBUG: Missing values - userId:", auth?.user?.user_id, "roomId:", roomId);
		}
	};

	const handleLeaveRoom = () => {
		console.log("[DuelLobby] Leave room button clicked");
		// Send explicit leave message before disconnecting
		send({
			type: "room.leave",
			data: { reason: "navigation" },
		});
		// Disconnect WebSocket
		disconnect();
		// Navigate to home
		navigate("/home");
	};

	const handleSettingsChange = (message: ClientMessage) => {
		console.log("[DuelLobby] Game settings change requested:", message);
		send(message);
	};

	// プレイヤーリストを表示する関数
	const playerList = () => {
		const players = [];
		if (auth?.user && currentUser) {
			const readyStatus = currentUser.ready ? "Ready" : "Waiting";
			players.push(
				<div
					className="player-item bg-[var(--background)] border border-[var(--primary)] m-2 p-3 rounded"
					key="player1"
				>
					<NameDisplay name={auth.user.name} />
					<div className="text-sm mt-1 text-[var(--secondary)]">{readyStatus}</div>
				</div>
			);
		}
		if (opponent) {
			const readyStatus = opponent.ready ? "Ready" : "Waiting";
			players.push(
				<div
					className="player-item bg-[var(--background)] border border-[var(--primary)] m-2 p-3 rounded"
					key="player2"
				>
					<NameDisplay name={opponent.name} />
					<div className="text-sm mt-1 text-[var(--secondary)]">{readyStatus}</div>
				</div>
			);
		} else {
			players.push(
				<div
					className="player-item bg-[var(--background)] border border-[var(--primary)] m-2 p-3 rounded"
					key="player2-waiting"
				>
					<NameDisplay name="Waiting for opponent..." />
					<div className="text-sm mt-1 text-[var(--secondary)]">Waiting</div>
				</div>
			);
		}
		return <>{players}</>;
	};

	return (
		<>
			<Title text="PONG" />
			{/* カスタムマッチの場合、マッチングIDを表示 */}
			{!isRandom && roomId && (
				<div className="text-center p-4 bg-[var(--background)] border border-[var(--secondary)] rounded-lg m-4">
					<h3 className="text-lg font-bold text-[var(--secondary)]">Custom Match ID</h3>
					<p className="text-2xl font-mono font-bold text-[var(--primary)]">{roomId}</p>
					<p className="text-sm text-[var(--primary)]">
						Share this ID with your friend to join the match
					</p>
				</div>
			)}
			<div className="bg-[var(--background)] border border-[var(--primary)] rounded-lg flex flex-col md:flex-row justify-center items-center h-full p-4">
				{/* 左側: プレイヤー表示 */}
				<div className="flex-1 flex flex-col items-center justify-center p-4 rounded-lg shadow-lg m-2">
					{playerList()}
				</div>

				{/* 右側: ボール速度選択とゲーム開始ボタン */}
				<div className="flex-1 flex flex-col items-center justify-center p-4  m-2">
					{/* ランダムマッチでない場合のみGameConfigを表示 */}
					{!(roomIsRandom || isRandom) && (
						<GameConfig
							currentSettings={gameSettings}
							isOwner={ownerId === auth?.user?.user_id?.toString()}
							isRandom={roomIsRandom || isRandom}
							onSettingsChange={handleSettingsChange}
						/>
					)}
					<button
						className={`mt-8 px-8 py-4 text-white text-xl font-bold rounded-lg shadow-md transition duration-300 ${
							currentUser?.ready
								? "bg-[var(--buttonHover)] text-[var(--primary)] cursor-not-allowed opacity-50"
								: "bg-[var(--primary)] hover:bg-[var(--buttonHover)] text-[var(--background)]"
						}`}
						onClick={handleReadyClick}
						disabled={currentUser?.ready || !roomId}
					>
						{currentUser?.ready ? "Ready" : "Get Ready"}
					</button>
					<Button text="Leave Room" onClick={handleLeaveRoom} />
				</div>
			</div>
		</>
	);
};
