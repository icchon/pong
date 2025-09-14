import React from "react";
import { useNavigate } from "react-router-dom";
import { GameConfig } from "../ui/GameConfig";
import { useUser } from "../../app/model/UserContext";
import { Title } from "../ui/Title";
import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import { TournamentBracketDisplay } from "../ui/TournamentBracketDisplay";
import type { ClientMessage } from "@pong/shared/types/events";
import type { RoomStatusData } from "@pong/shared/types/room";
import type { TournamentStatusData, TournamentBracketData } from "@pong/shared/types/tournament";

interface GameLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void;
	roomId?: string;
	isRandom?: boolean;
	send: (message: ClientMessage) => boolean;
	disconnect: () => void;
	connect: () => void;
	isConnected: boolean;
	gameType: "duel" | "tournament";
	useLobbyHook?: (roomStatus?: RoomStatusData | null) => any; // DuelLobby用のuseDuelLobbyフック（オプション）
	roomStatus?: RoomStatusData | null;
	tournamentStatus?: TournamentStatusData | null;
	tournamentBracket?: TournamentBracketData | null;
	connectionStatus?: "disconnected" | "connecting" | "connected" | "error";
	isNavigating?: boolean;
}

export const GameLobby: React.FC<GameLobbyProps> = ({
	setRenderState,
	roomId,
	isRandom,
	send,
	disconnect,
	connect,
	isConnected,
	gameType,
	useLobbyHook,
	roomStatus,
	tournamentStatus,
	tournamentBracket,
	isNavigating: parentIsNavigating,
}) => {
	const { user } = useUser();
	const navigate = useNavigate();
	const [isNavigating, setIsNavigating] = React.useState(false);

	// Duel用のフックがある場合は使用、Tournament用は独自ロジック
	const lobbyData = useLobbyHook ? useLobbyHook(roomStatus) : null;
	
	// DEBUG: lobbyDataの変更を監視
	React.useEffect(() => {
		if (gameType === "duel") {
			console.log("[GameLobby] lobbyData updated:", lobbyData);
		}
	}, [lobbyData, gameType]);

	// WebSocketの準備ができたら接続（URLとプロトコルが揃ったとき）
	React.useEffect(() => {
		const anyNavigating = isNavigating || parentIsNavigating;
		if (roomId && !isConnected && !anyNavigating) {
			console.log(`[${gameType}Lobby] Attempting to connect to room (with navigation check)`);
			setTimeout(() => connect(), 0);
		} else if (anyNavigating) {
			console.log(`[${gameType}Lobby] Skipping connection due to navigation in progress (local: ${isNavigating}, parent: ${parentIsNavigating})`);
		}
	}, [roomId, isConnected, connect, gameType, isNavigating, parentIsNavigating]);

	const handleReadyClick = () => {
		console.log(`${gameType} Ready button clicked`);
		console.log("DEBUG: userId =", user?.user_id, ", roomId =", roomId);
		if (user?.user_id && roomId) {
			// トーナメントでは game.ready のみ使用（tournament.readyは削除）
			// duelでは duel.ready または game.ready を使用
			let messageType: "duel.ready" | "game.ready";
			
			if (gameType === "tournament") {
				// トーナメントでは常に game.ready を使用
				messageType = "game.ready";
				console.log(`[Tournament] Using ${messageType}`);
			} else {
				// Duel の場合: 参加者が揃っていない場合はduel.ready、揃っている場合はgame.ready
				const hasAllPlayers = roomStatus && roomStatus.players.length >= 2;
				const isWaitingInLobby = !hasAllPlayers;
				messageType = isWaitingInLobby ? "duel.ready" : "game.ready";
				console.log(`[Duel] Using ${messageType} (hasAllPlayers: ${hasAllPlayers})`);
			}
			
			const sent = send({
				type: messageType,
				data: {},
			});
			console.log(`DEBUG: ${gameType} Message sent status:`, sent);
		} else {
			console.warn(`Cannot send ${gameType} ready message: userId or roomId is missing.`);
			console.warn("DEBUG: Missing values - userId:", user?.user_id, "roomId:", roomId);
		}
	};

	const handleLeaveRoom = () => {
		console.log(`[${gameType}Lobby] Leave room button clicked (with navigation state)`);
		
		// Set navigating state to prevent reconnection
		setIsNavigating(true);
		
		// Navigate FIRST to unmount components immediately  
		navigate("/home");
		
		// Then clean up WebSocket
		if (isConnected) {
			send({
				type: "room.leave",
				data: { reason: "navigation" },
			});
		}
		disconnect();
	};

	const handleSettingsChange = (message: ClientMessage) => {
		console.log(`[${gameType}Lobby] Game settings change requested:`, message);
		send(message);
	};

	// プレイヤーリストを表示する関数
	const playerList = () => {
		if (gameType === "duel" && lobbyData) {
			// Duel用: 既存のロジックを使用
			const { opponent, currentUser } = lobbyData;
			const players = [];
			
			if (user && currentUser) {
				const readyStatus = currentUser.ready ? "Ready" : "Waiting";
				players.push(
					<div
						className="player-item bg-[var(--background)] border border-[var(--primary)] m-2 p-3 rounded"
						key="player1"
					>
						<NameDisplay name={user?.name || "Unknown"} />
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
		} else {
			// Tournament用: roomStatusを使用して実際のプレイヤーを表示
			const actualPlayers = roomStatus?.players || [];
			const maxParticipants = tournamentStatus?.max_participants || 4;
			const totalSlots = maxParticipants; // Use actual tournament size
			
			const players = Array.from({ length: totalSlots }, (_, i) => {
				const player = actualPlayers[i];
				const isCurrentUser = player && user && player.id === user.user_id.toString();
				const isEmpty = !player;
				const playerName = player ? player.name : "Waiting...";

				return (
					<div
						className={`player-item bg-gradient-to-r from-gray-800 to-gray-900 border-2 rounded-lg p-4 transition-all duration-300 w-full ${
							isCurrentUser 
								? "border-[var(--primary)] shadow-lg shadow-[var(--primary)]/20" 
								: isEmpty 
									? "border-gray-600 opacity-60" 
									: "border-[var(--secondary)] shadow-lg shadow-[var(--secondary)]/20"
						}`}
						key={i}
					>
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-4">
								<div 
									className={`font-bold text-lg ${
										isCurrentUser 
											? "text-[var(--primary)]" 
											: isEmpty 
												? "text-gray-500" 
												: "text-[var(--secondary)]"
									}`}
								>
									#{i + 1}
								</div>
								<div>
									<NameDisplay 
										name={playerName} 
										className={`text-lg font-semibold ${
											isEmpty ? "italic text-gray-400" : "text-white"
										}`}
									/>
								</div>
							</div>
							<div className="flex items-center gap-3">
								{isCurrentUser && (
									<span className="inline-flex items-center px-3 py-1 text-sm bg-[var(--primary)] text-white rounded-full font-bold">
										YOU
									</span>
								)}
							</div>
						</div>
					</div>
				);
			});
			return <div className="flex flex-col gap-3 w-full">{players}</div>;
		}
	};

	const titleText = gameType === "tournament" ? "TOURNAMENT PONG" : "PONG";
	const isCurrentUserReady = gameType === "duel" && lobbyData ? lobbyData.currentUser?.ready : false;

	// 現在のユーザーが試合参加者かチェック
	const isCurrentUserInMatch = (match: any): boolean => {
		if (!user || !match) return false;
		const userId = user.user_id.toString();
		return (match.player1?.id === userId) || (match.player2?.id === userId);
	};

	return (
		<div className="flex flex-col items-center w-full h-screen bg-[var(--background)] px-4">
			<Title text={titleText} />
			
			{/* Room ID表示 - Random matchでは非表示 */}
			{roomId && !isRandom && (
				<div className="text-center p-4 bg-black/60 border border-[var(--secondary)] rounded-lg mb-6 backdrop-blur-sm">
					<h3 className="text-lg font-bold text-[var(--secondary)] mb-2">
						{gameType === "tournament" ? "Tournament Room" : "Custom Match ID"}
					</h3>
					<div className="flex items-center justify-center gap-3 bg-gray-800/50 border border-[var(--primary)]/30 rounded-lg p-3">
						<span className="text-xl font-mono font-bold text-[var(--primary)]">
							{roomId}
						</span>
					</div>
				</div>
			)}

			{/* メインコンテナ */}
			<div className="w-full max-w-6xl bg-black/60 border border-[var(--primary)] rounded-xl shadow-2xl backdrop-blur-sm">
				<div className="flex flex-col lg:flex-row">
					{/* 左側: プレイヤー表示 */}
					<div className="flex-1 p-6">
						<h3 className="text-xl font-bold text-[var(--secondary)] mb-4 text-center">
							{gameType === "tournament" 
								? `Tournament Bracket (${tournamentStatus?.max_participants || 4} Players)` 
								: "Players"
							}
						</h3>
						
						{/* Tournament Status Information */}
						{gameType === "tournament" && tournamentStatus && (
							<div className="mb-4 p-3 bg-gray-800/50 rounded-lg border border-gray-600">
								<div className="text-sm text-gray-300 space-y-1">
									<div>Status: <span className="text-[var(--secondary)] font-bold">{tournamentStatus.status}</span></div>
									<div>Players: <span className="text-[var(--primary)]">{tournamentStatus.current_participants}/{tournamentStatus.max_participants}</span></div>
									{tournamentStatus.current_round > 0 && (
										<div>Round: <span className="text-[var(--primary)]">{tournamentStatus.current_round}/{tournamentStatus.total_rounds}</span></div>
									)}
									{tournamentStatus.current_match && (
										<div>Current Match: 
											<span className="text-blue-400 font-bold ml-1">
												{tournamentStatus.current_match.player1?.name || 'TBD'} vs {tournamentStatus.current_match.player2?.name || 'TBD'}
											</span>
										</div>
									)}
									{tournamentStatus.winner && (
										<div>Winner: <span className="text-yellow-400 font-bold">{tournamentStatus.winner.name}</span></div>
									)}
								</div>
							</div>
						)}
						
						{/* Tournament Bracket Display */}
						{gameType === "tournament" && tournamentStatus && tournamentStatus.status === "in_progress" && (
							<TournamentBracketDisplay 
								tournamentStatus={tournamentStatus}
								tournamentBracket={tournamentBracket}
								currentUserId={user?.user_id?.toString()}
							/>
						)}
						
						{playerList()}
					</div>

					{/* 右側: コントロール */}
					<div className="flex-1 p-6 border-t lg:border-t-0 lg:border-l border-gray-700">
						<div className="flex flex-col items-center space-y-6">
							{/* ゲーム設定 (Duelの場合のみ、かつランダムでない場合) */}
							{gameType === "duel" && !(isRandom) && lobbyData && (
								<GameConfig
									currentSettings={lobbyData.gameSettings}
									isOwner={lobbyData.ownerId === user?.user_id?.toString()}
									isRandom={isRandom || false}
									onSettingsChange={handleSettingsChange}
								/>
							)}
							

							{/* アクションボタン */}
							<div className="space-y-4">
								{/* Tournament: ready button only shown for current match participants */}
								{/* Duel: ready button always shown */}
								{(gameType === "duel" || 
								  (gameType === "tournament" && tournamentStatus && tournamentStatus.current_match && 
								   isCurrentUserInMatch(tournamentStatus.current_match))) && (
									<button
										className={`w-full px-8 py-4 text-xl font-bold rounded-lg shadow-lg transition-all duration-200 orbitron-400 ${
											isCurrentUserReady
												? "bg-gray-600 text-gray-400 cursor-not-allowed"
												: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
										}`}
										onClick={handleReadyClick}
										disabled={!isConnected || isCurrentUserReady}
									>
										{gameType === "tournament" 
											? "READY FOR MATCH" 
											: isCurrentUserReady 
												? "READY" 
												: "GET READY"
										}
									</button>
								)}
								
								{/* Tournament waiting message */}
								{gameType === "tournament" && (!tournamentStatus || tournamentStatus.status === "waiting") && (
									<div className="w-full px-8 py-4 text-center bg-blue-600/20 border border-blue-500 rounded-lg">
										<div className="text-blue-300 font-bold text-lg">Waiting for players...</div>
										<div className="text-sm text-blue-400 mt-1">
											Tournament will start automatically when all slots are filled
										</div>
									</div>
								)}
								
								{/* Tournament spectating message */}
								{gameType === "tournament" && tournamentStatus && tournamentStatus.current_match && 
								 !isCurrentUserInMatch(tournamentStatus.current_match) && (
									<div className="w-full px-8 py-4 text-center bg-purple-600/20 border border-purple-500 rounded-lg">
										<div className="text-purple-300 font-bold text-lg">Spectating Mode</div>
										<div className="text-sm text-purple-400 mt-1">
											Watch the current match: {tournamentStatus.current_match.player1?.name} vs {tournamentStatus.current_match.player2?.name}
										</div>
									</div>
								)}
								
								<button
									onClick={handleLeaveRoom}
									className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors duration-200 orbitron-400"
								>
									{gameType === "tournament" ? "LEAVE TOURNAMENT" : "LEAVE ROOM"}
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};