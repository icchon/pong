import React from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../../app/model/UserContext";
import { Title } from "../../../shared/ui/Title";
import { NameDisplay } from "../../../entities/user/ui/NameDisplay";
import type { ClientMessage } from "../../../../../shared/types/events";
import type { RoomStatusData } from "@pong/shared/types/room";
import type { TournamentStatusData, TournamentBracketData } from "@pong/shared/types/tournament";

interface TournamentLobbyProps {
	setRenderState: (state: "lobby" | "playing") => void;
	roomId?: string;
	isRandom?: boolean;
	send: (message: ClientMessage) => boolean;
	disconnect: () => void;
	connect: () => void;
	isConnected: boolean;
	roomStatus?: RoomStatusData | null;
	tournamentStatus?: TournamentStatusData | null;
	tournamentBracket?: TournamentBracketData | null;
}

export const TournamentLobby: React.FC<TournamentLobbyProps> = ({
	setRenderState,
	roomId,
	isRandom,
	send,
	disconnect,
	connect,
	isConnected,
	roomStatus,
	tournamentStatus,
	tournamentBracket,
}) => {
	const { user } = useUser();
	const navigate = useNavigate();
	const [hasLeftRoom, setHasLeftRoom] = React.useState(false);
	
	console.log("[TournamentLobby] Received roomId:", roomId);
	console.log("[TournamentLobby] tournamentStatus:", tournamentStatus);
	console.log("[TournamentLobby] roomStatus:", roomStatus);
	console.log("[TournamentLobby] tournamentBracket:", tournamentBracket);
	console.log("[TournamentLobby] user:", user);
	
	// 詳細デバッグ情報
	if (tournamentStatus) {
		console.log("[TournamentLobby] Tournament Status Details:", {
			status: tournamentStatus.status,
			current_match: tournamentStatus.current_match,
			current_round: tournamentStatus.current_round,
			total_rounds: tournamentStatus.total_rounds
		});
		
		if (tournamentStatus.current_match) {
			const isPlayer1Match = tournamentStatus.current_match.player1?.id === user?.user_id?.toString();
			const isPlayer2Match = tournamentStatus.current_match.player2?.id === user?.user_id?.toString();
			const isCurrentUserPlaying = isPlayer1Match || isPlayer2Match;
			
			console.log("[TournamentLobby] Current Match DEBUG:", {
				player1: tournamentStatus.current_match.player1,
				player2: tournamentStatus.current_match.player2,
				match_id: tournamentStatus.current_match.match_id,
				current_user_id: user?.user_id,
				current_user_id_string: user?.user_id?.toString(),
				player1_id: tournamentStatus.current_match.player1?.id,
				player2_id: tournamentStatus.current_match.player2?.id,
				is_player1_match: isPlayer1Match,
				is_player2_match: isPlayer2Match,
				IS_CURRENT_USER_PLAYING: isCurrentUserPlaying,
				WILL_SHOW_READY_SCREEN: tournamentStatus.status === "in_progress" && isCurrentUserPlaying
			});
		}
	}

	// 初回マウント時のみ接続（退出していない場合のみ）
	React.useEffect(() => {
		if (roomId && !isConnected && !hasLeftRoom) {
			console.log("[TournamentLobby] Connecting to room");
			// ハンドラー登録が完了するのを待つため少し遅延
			setTimeout(() => connect(), 0);
		}
	}, [roomId, isConnected, connect, hasLeftRoom]);


	const handleStartTournament = () => {
		console.log("[TournamentLobby] Start tournament button clicked");
		if (user?.user_id && roomId) {
			const sent = send({
				type: "tournament.start" as any,
				data: {},
			});
			console.log("Tournament start message sent status:", sent);
		} else {
			console.warn("Cannot start tournament: userId or roomId is missing.");
		}
	};

	const handleReadyClick = () => {
		console.log("[TournamentLobby] Ready button clicked");
		if (user?.user_id && roomId) {
			// トーナメント内の各マッチでは game.ready を使用
			const sent = send({
				type: "game.ready",
				data: {},
			});
			console.log(`game.ready message sent status:`, sent);
		} else {
			console.warn("Cannot send ready message: userId or roomId is missing.");
		}
	};

	const handleLeaveRoom = () => {
		console.log("[TournamentLobby] Leave room button clicked");
		setHasLeftRoom(true); // 退出状態を設定して再接続を防ぐ
		// Send explicit leave message if connected
		if (isConnected) {
			send({
				type: "room.leave",
				data: { reason: "navigation" },
			});
		}
		// Disconnect WebSocket
		disconnect();
		// Navigate to home
		navigate("/home");
	};

	// トーナメントプレイヤーリストを表示する関数
	const playerList = () => {
		// tournamentStatusがない場合はデフォルト値を使用
		const maxParticipants = tournamentStatus?.max_participants || 4;
		const actualPlayers = roomStatus?.players || [];
		
		if (!roomStatus) {
			console.log("[TournamentLobby] No roomStatus, returning null");
			return null;
		}
		
		console.log("[TournamentLobby] playerList - maxParticipants:", maxParticipants);
		console.log("[TournamentLobby] playerList - actualPlayers:", actualPlayers);
		console.log("[TournamentLobby] playerList - actualPlayers.length:", actualPlayers.length);
		
		const players = Array.from({ length: maxParticipants }, (_, i) => {
			const player = actualPlayers[i];
			const isCurrentUser = player && user && player.id === user.user_id.toString();
			const isEmpty = !player;
			const playerName = player ? player.name : "Waiting...";
			
			console.log(`[TournamentLobby] Player slot ${i}:`, {
				player,
				isCurrentUser,
				isEmpty,
				playerName,
				userId: user?.user_id
			});

			return (
				<div
					className={`player-item bg-gradient-to-br from-gray-800 to-gray-900 border-2 rounded-lg p-4 m-2 transition-all duration-300 ${
						isCurrentUser 
							? "border-[var(--primary)] shadow-lg shadow-[var(--primary)]/20" 
							: isEmpty 
								? "border-gray-600 opacity-60" 
								: "border-[var(--secondary)] shadow-lg shadow-[var(--secondary)]/20"
					}`}
					key={i}
				>
					<div className="text-center">
						<div 
							className={`font-bold text-sm ${
								isCurrentUser 
									? "text-[var(--primary)]" 
									: isEmpty 
										? "text-gray-500" 
										: "text-[var(--secondary)]"
							}`}
						>
							#{i + 1}
						</div>
						<NameDisplay 
							name={playerName} 
							className={`mt-2 text-lg font-semibold ${
								isEmpty ? "italic text-gray-400" : "text-white"
							}`}
						/>
						{isCurrentUser && (
							<div className="mt-2">
								<span className="inline-flex items-center px-3 py-1 text-sm bg-[var(--primary)] text-white rounded-full font-bold">
									YOU
								</span>
							</div>
						)}
					</div>
				</div>
			);
		});
		
		// プレイヤー数に応じてグリッドのカラム数を決定
		const getGridCols = (playerCount: number) => {
			if (playerCount <= 4) return "grid-cols-2";
			if (playerCount <= 6) return "grid-cols-3";
			return "grid-cols-4";
		};
		
		return <div className={`grid ${getGridCols(maxParticipants)} gap-4 w-full`}>{players}</div>;
	};

	// トーナメント終了時の結果表示
	if (tournamentStatus && tournamentStatus.status === "finished") {
		console.log("[TournamentLobby] Showing tournament results - winner:", tournamentStatus.winner);
		return (
			<div className="flex flex-col items-center justify-center w-full h-screen bg-[var(--background)] px-4">
				<Title text="TOURNAMENT RESULTS" />
				
				<div className="text-center p-8 bg-black/60 border border-[var(--accent)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
					<div className="mb-8">
						<div className="mb-6">
							<div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center">
								<span className="text-4xl">🏆</span>
							</div>
							<h2 className="text-4xl font-bold text-[var(--accent)] mb-2">Tournament Complete!</h2>
							<div className="text-2xl font-bold text-white mb-4">
								Winner: <span className="text-[var(--secondary)]">{tournamentStatus.winner?.name || "Unknown"}</span>
							</div>
							<p className="text-lg text-gray-300 mb-4">
								Congratulations to all participants!
							</p>
						</div>
						
						{/* Tournament Summary */}
						<div className="bg-gray-800/50 rounded-lg p-4 mb-6">
							<h3 className="text-xl font-bold text-[var(--primary)] mb-3">Tournament Summary</h3>
							<div className="grid grid-cols-2 gap-4 text-sm">
								<div>
									<span className="text-gray-400">Total Rounds:</span>
									<span className="text-white ml-2">{tournamentStatus.total_rounds}</span>
								</div>
								<div>
									<span className="text-gray-400">Participants:</span>
									<span className="text-white ml-2">{tournamentStatus.total_participants}</span>
								</div>
							</div>
						</div>
					</div>

					<button
						onClick={handleLeaveRoom}
						className="w-full px-8 py-4 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] hover:from-[var(--primary)]/90 hover:to-[var(--secondary)]/90 text-white text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 hover:scale-105"
					>
						BACK TO HOME
					</button>
				</div>
			</div>
		);
	}

	// トーナメント進行中の表示判定
	if (tournamentStatus && tournamentStatus.status === "in_progress") {
		// 現在のユーザーが対戦中の場合
		if (tournamentStatus.current_match && user?.user_id && 
			(tournamentStatus.current_match.player1?.id === user.user_id.toString() ||
			 tournamentStatus.current_match.player2?.id === user.user_id.toString())) {
			
			// 対戦中プレイヤーの場合は通常の画面を表示（後でゲーム画面に切り替わる）
			// 今はシンプルに待機メッセージを表示
			return (
				<div className="flex flex-col items-center justify-center w-full h-screen bg-[var(--background)] px-4">
					<Title text="TOURNAMENT PONG" />
					
					<div className="text-center p-8 bg-black/60 border border-[var(--accent)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
						<div className="mb-6">
							<h2 className="text-3xl font-bold text-[var(--accent)] mb-4">Your Match</h2>
							<div className="text-xl text-white mb-4">
								{tournamentStatus.current_match.player1?.name} vs {tournamentStatus.current_match.player2?.name}
							</div>
							<p className="text-lg text-gray-300 mb-4">準備ができたらREADYボタンを押してください</p>
						</div>

						{/* Ready Button */}
						<button
							onClick={handleReadyClick}
							disabled={!isConnected}
							className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 mb-4 ${
								!isConnected
									? "bg-gray-600 text-gray-400 cursor-not-allowed"
									: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
							}`}
						>
							READY FOR MATCH
						</button>

						<button
							onClick={handleLeaveRoom}
							className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors duration-200 orbitron-400"
						>
							LEAVE TOURNAMENT
						</button>
					</div>
				</div>
			);
		}

		// 対戦していないプレイヤーの場合は待機メッセージ
		return (
			<div className="flex flex-col items-center justify-center w-full h-screen bg-[var(--background)] px-4">
				<Title text="TOURNAMENT PONG" />
				
				<div className="text-center p-8 bg-black/60 border border-[var(--primary)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
					<div className="mb-6">
						<div className="w-16 h-16 mx-auto mb-4 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
						<h2 className="text-2xl font-bold text-[var(--primary)] mb-4">Tournament in Progress</h2>
						<p className="text-lg text-white mb-2">現在他のプレイヤーの対戦を待っています...</p>
						<p className="text-sm text-gray-300 mb-4">Please wait while other players compete.</p>
						
						{tournamentStatus.current_match && (
							<div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
								<h3 className="text-lg font-bold text-[var(--secondary)] mb-2">Current Match</h3>
								<p className="text-white">
									{tournamentStatus.current_match.player1?.name} vs {tournamentStatus.current_match.player2?.name}
								</p>
								<p className="text-sm text-gray-300 mt-1">
									Round {tournamentStatus.current_round} of {tournamentStatus.total_rounds}
								</p>
							</div>
						)}
					</div>

					<button
						onClick={handleLeaveRoom}
						className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors duration-200 orbitron-400"
					>
						LEAVE TOURNAMENT
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col items-center w-full h-screen bg-[var(--background)] px-4">
			<Title text="TOURNAMENT PONG" />
			
			{/* Room ID表示 */}
			{roomId && (
				<div className="text-center p-4 bg-black/60 border border-[var(--secondary)] rounded-lg mb-6 backdrop-blur-sm">
					<h3 className="text-lg font-bold text-[var(--secondary)] mb-2">Tournament Room</h3>
					<p className="text-2xl font-mono font-bold text-[var(--primary)]">{roomId}</p>
					<p className="text-sm text-[var(--primary)] opacity-75">
						Share this ID with players to join the tournament
					</p>
				</div>
			)}

			{/* メインコンテナ */}
			<div className="w-full max-w-6xl bg-black/60 border border-[var(--primary)] rounded-xl shadow-2xl backdrop-blur-sm">
				<div className="flex flex-col lg:flex-row">
					{/* 左側: プレイヤーリスト */}
					<div className="flex-1 p-6">
						<h3 className="text-xl font-bold text-[var(--secondary)] mb-4 text-center">
							{tournamentStatus ? 
								`Tournament Players (${tournamentStatus.max_participants} Max)` : 
								"Tournament Players"
							}
						</h3>
						{playerList()}
					</div>

					{/* 右側: コントロール */}
					<div className="flex-1 p-6 border-t lg:border-t-0 lg:border-l border-gray-700">
						<div className="flex flex-col items-center space-y-6">
							{/* Tournament Status Information */}
							{tournamentStatus && (
								<div className="w-full p-4 bg-gray-800/50 rounded-lg border border-gray-600">
									<div className="text-sm text-gray-300 space-y-1 text-center">
										<div>Status: <span className="text-[var(--secondary)] font-bold">{tournamentStatus.status}</span></div>
										<div>Players: <span className="text-[var(--primary)]">{roomStatus?.players?.length || 0}/{tournamentStatus.max_participants}</span></div>
										{tournamentStatus.current_round > 0 && (
											<div>Round: <span className="text-[var(--primary)]">{tournamentStatus.current_round}/{tournamentStatus.total_rounds}</span></div>
										)}
									</div>
								</div>
							)}
							
							{/* 接続状態 */}
							<div className="text-center">
								<div className="flex items-center justify-center gap-2 mb-4">
									<span className="text-gray-300">Connection:</span>
									{isConnected ? (
										<span className="text-[var(--primary)] font-bold flex items-center gap-1">
											<div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
											CONNECTED
										</span>
									) : (
										<span className="text-red-400 font-bold flex items-center gap-1">
											<div className="w-2 h-2 bg-red-400 rounded-full"></div>
											DISCONNECTED
										</span>
									)}
								</div>
							</div>

							{/* アクションボタン */}
							<div className="space-y-4 w-full">
								{/* Tournament Start Button (オーナーのみ表示) */}
								{(!tournamentStatus || tournamentStatus.status === "waiting") && 
								 roomStatus?.ownerId === user?.user_id?.toString() && (
									<button
										onClick={handleStartTournament}
										disabled={!isConnected || (roomStatus?.players?.length || 0) < (tournamentStatus?.max_participants || 4)}
										className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 ${
											!isConnected || (roomStatus?.players?.length || 0) < (tournamentStatus?.max_participants || 4)
												? "bg-gray-600 text-gray-400 cursor-not-allowed"
												: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
										}`}
									>
										START TOURNAMENT
									</button>
								)}

								{/* Ready Button - トーナメント中で自分が対戦者の場合のみ表示 */}
								{tournamentStatus && tournamentStatus.status === "in_progress" && 
								 tournamentStatus.current_match && user?.user_id && 
								 (tournamentStatus.current_match.player1?.id === user.user_id.toString() ||
								  tournamentStatus.current_match.player2?.id === user.user_id.toString()) && (
									<button
										onClick={handleReadyClick}
										disabled={!isConnected}
										className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 ${
											!isConnected
												? "bg-gray-600 text-gray-400 cursor-not-allowed"
												: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
										}`}
									>
										READY FOR MATCH
									</button>
								)}

								<button
									onClick={handleLeaveRoom}
									className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors duration-200 orbitron-400"
								>
									LEAVE TOURNAMENT
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};
