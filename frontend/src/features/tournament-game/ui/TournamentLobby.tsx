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
	gameStartReceived?: boolean;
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
	gameStartReceived,
}) => {
	const { user } = useUser();
	const navigate = useNavigate();
	const [hasLeftRoom, setHasLeftRoom] = React.useState(false);
	const [isReady, setIsReady] = React.useState(false);

	// 初回マウント時のみ接続（退出していない場合のみ）
	React.useEffect(() => {
		if (roomId && !isConnected && !hasLeftRoom) {
			// ハンドラー登録が完了するのを待つため少し遅延
			setTimeout(() => connect(), 0);
		}
	}, [roomId, isConnected, connect, hasLeftRoom]);

	// 接続完了後にサーバーが自動的にルーム状態とトーナメント状態を送信するので、
	// クライアント側からのリクエストは不要

	// 対戦していないプレイヤーの場合は観戦画面
	// 現在の対戦を観戦できるように setRenderState("playing") を呼び出す
	React.useEffect(() => {
		// game.startが受信された場合は、自動的なrenderState変更をスキップ
		if (gameStartReceived) {
			return;
		}

		if (
			tournamentStatus &&
			tournamentStatus.status === "in_progress" &&
			tournamentStatus.current_match &&
			user?.user_id
		) {
			const isPlayer1 =
				tournamentStatus.current_match.player1?.id === user.user_id.toString();
			const isPlayer2 =
				tournamentStatus.current_match.player2?.id === user.user_id.toString();
			const isPlaying = isPlayer1 || isPlayer2;

			// spectatorが観戦画面に遷移するのは、実際にゲームが開始された場合のみ
			// ready待ちの段階では lobby に留まってブラケットとマッチ情報を表示
			if (!isPlaying && tournamentStatus.current_match.status === "in_progress") {
				// 観戦者として "playing" 状態に移行してゲーム画面を表示
				setRenderState("playing");
			}
			// マッチはあるがまだ開始されていない場合はlobbyに留まる
		} else if (
			tournamentStatus &&
			tournamentStatus.status === "in_progress" &&
			!tournamentStatus.current_match
		) {
			// 現在の試合がない場合はロビーに戻る
			setRenderState("lobby");
		}
	}, [tournamentStatus, user, setRenderState, gameStartReceived]);

	const handleStartTournament = () => {
		if (user?.user_id && roomId) {
			send({
				type: "tournament.start",
				data: {},
			});
		} else {
			// console.warn("Cannot start tournament: userId or roomId is missing.");
		}
	};

	const handleReadyClick = () => {
		if (user?.user_id && roomId && !isReady) {
			setIsReady(true);
			// トーナメント内の各マッチでは game.ready を使用
			send({
				type: "game.ready",
				data: {},
			});
			// 3秒後にready状態をリセット（実際のゲーム開始までのフィードバック）
			setTimeout(() => setIsReady(false), 3000);
		} else {
			// console.warn(
			// 	"Cannot send ready message: userId or roomId is missing, or already ready."
			// );
		}
	};

	const handleLeaveRoom = () => {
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

	// トーナメントプレイヤーリストをuseMemoで管理
	const playerList = React.useMemo(() => {
		// tournamentStatusがない場合はデフォルト値を使用
		const maxParticipants = tournamentStatus?.max_participants || 4;
		const actualPlayers = roomStatus?.players || [];

		if (!roomStatus) {
			return null;
		}

		const players = Array.from({ length: maxParticipants }, (_, i) => {
			const player = actualPlayers[i];
			const isCurrentUser = player && user && player.id === user.user_id.toString();
			const isEmpty = !player;
			const playerName = player ? player.name : "Waiting...";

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
	}, [roomStatus, tournamentStatus, user]);

	// トーナメント終了時の結果表示
	if (tournamentStatus && tournamentStatus.status === "finished") {
		return (
			<div className="flex flex-col items-center justify-center w-full h-screen bg-[var(--background)] px-4">
				<Title text="TOURNAMENT RESULTS" />

				<div className="text-center p-8 bg-black/60 border border-[var(--accent)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
					<div className="mb-8">
						<div className="mb-6">
							<h2 className="text-4xl font-bold text-[var(--accent)] mb-2">
								Tournament Complete!
							</h2>
							<div className="text-2xl font-bold text-white mb-4">
								Winner:{" "}
								<span className="text-[var(--secondary)]">
									{tournamentStatus.winner?.name || "Unknown"}
								</span>
							</div>
							<p className="text-lg text-gray-300 mb-4">
								Congratulations to all participants!
							</p>
						</div>
					</div>

					<button
						onClick={handleLeaveRoom}
						className="w-full px-8 py-4 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] hover:from-[var(--primary)]/90 hover:to-[var(--secondary)]/90 text-white text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 hover:scale-105"
					>
						OK
					</button>
				</div>
			</div>
		);
	}

	// トーナメント進行中の表示判定
	if (tournamentStatus && tournamentStatus.status === "in_progress") {
		// 現在のユーザーが対戦中の場合

		if (
			tournamentStatus.current_match &&
			user?.user_id &&
			(tournamentStatus.current_match.player1?.id === user.user_id.toString() ||
				tournamentStatus.current_match.player2?.id === user.user_id.toString())
		) {
			// 対戦中プレイヤーの場合：readyボタンあり
			return (
				<div className="flex flex-col items-center w-full h-screen bg-[var(--background)] px-4 pt-8">
					{/* タイトルコンテナ - ブラケットとの重複を避けるため左側に配置 */}
					<div className="w-full max-w-6xl flex justify-between items-start mb-6">
						<div className="flex-1">
							<Title text="TOURNAMENT PONG" />
						</div>
						{/* ブラケット用のスペースを確保 */}
						<div className="w-64 md:w-80"></div>
					</div>

					<div className="flex-1 flex items-center justify-center">
						<div className="text-center p-8 bg-black/60 border border-[var(--accent)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
							<div className="mb-6">
								<h2 className="text-3xl font-bold text-[var(--accent)] mb-4">
									Your Match
								</h2>
								<div className="text-2xl text-white mb-2">
									<span className="text-[var(--secondary)]">
										{tournamentStatus.current_match.player1?.name}
									</span>
									<span className="text-[var(--primary)] mx-4">VS</span>
									<span className="text-[var(--secondary)]">
										{tournamentStatus.current_match.player2?.name}
									</span>
								</div>
								<div className="text-lg text-gray-300 mb-4">
									Round {tournamentStatus.current_match.round_number} • Match{" "}
									{tournamentStatus.current_match.match_order_in_round}
								</div>
							</div>

							{/* Ready Button */}
							<button
								onClick={handleReadyClick}
								disabled={!isConnected || isReady}
								className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 ${
									!isConnected || isReady
										? "bg-gray-600 text-gray-400 cursor-not-allowed"
										: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
								}`}
							>
								{isReady ? "READY SENT!" : "READY FOR MATCH"}
							</button>
						</div>
					</div>
				</div>
			);
		}

		// 対戦していないプレイヤー（観戦者）の場合：readyボタンなし
		return (
			<div className="flex flex-col items-center w-full h-screen bg-[var(--background)] px-4 pt-8">
				{/* タイトルコンテナ - ブラケットとの重複を避けるため左側に配置 */}
				<div className="w-full max-w-6xl flex justify-between items-start mb-6">
					<div className="flex-1">
						<Title text="TOURNAMENT PONG" />
					</div>
					{/* ブラケット用のスペースを確保 */}
					<div className="w-64 md:w-80"></div>
				</div>

				<div className="flex-1 flex items-center justify-center">
					<div className="text-center p-8 bg-black/60 border border-[var(--accent)] rounded-xl shadow-2xl backdrop-blur-sm max-w-2xl">
						<div className="mb-6">
							<h2 className="text-3xl font-bold text-[var(--accent)] mb-4">
								Current Match
							</h2>
							{tournamentStatus?.current_match ? (
								<>
									<div className="text-2xl text-white mb-2">
										<span className="text-[var(--secondary)]">
											{tournamentStatus.current_match.player1?.name}
										</span>
										<span className="text-[var(--primary)] mx-4">VS</span>
										<span className="text-[var(--secondary)]">
											{tournamentStatus.current_match.player2?.name}
										</span>
									</div>
									<div className="text-lg text-gray-300 mb-4">
										Round {tournamentStatus.current_match.round_number} • Match{" "}
										{tournamentStatus.current_match.match_order_in_round}
									</div>
									<div className="text-lg text-[var(--primary)] font-semibold">
										Spectating
									</div>
								</>
							) : (
								<>
									<div className="w-16 h-16 mx-auto mb-4 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
									<p className="text-lg text-white mb-4">
										Please wait while other players compete.
									</p>
								</>
							)}
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col items-center w-full h-screen bg-[var(--background)] px-4 pt-8">
			{/* タイトルコンテナ - ブラケットとの重複を避けるため左側に配置 */}
			<div className="w-full max-w-6xl flex justify-between items-start mb-6">
				<div className="flex-1">
					<Title text="TOURNAMENT PONG" />
				</div>
				{/* ブラケット用のスペースを確保 */}
				<div className="w-64 md:w-80"></div>
			</div>

			{/* Room ID表示 */}
			{roomId && (
				<div className="text-center p-4 bg-black/60 border border-[var(--secondary)] rounded-lg mb-6 backdrop-blur-sm">
					<h3 className="text-lg font-bold text-[var(--secondary)] mb-2">
						Tournament Room
					</h3>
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
							{tournamentStatus
								? `Tournament Players (${tournamentStatus.max_participants} Max)`
								: "Tournament Players"}
						</h3>
						{playerList}
					</div>

					{/* 右側: コントロール */}
					<div className="flex-1 p-6 border-t lg:border-t-0 lg:border-l border-gray-700">
						<div className="flex flex-col items-center space-y-6">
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
											disabled={
												!isConnected ||
												(roomStatus?.players?.length || 0) <
													(tournamentStatus?.max_participants || 4)
											}
											className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 ${
												!isConnected ||
												(roomStatus?.players?.length || 0) <
													(tournamentStatus?.max_participants || 4)
													? "bg-gray-600 text-gray-400 cursor-not-allowed"
													: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
											}`}
										>
											START TOURNAMENT
										</button>
									)}

								{/* Ready Button - トーナメント中で自分が対戦者の場合のみ表示 */}
								{tournamentStatus &&
									tournamentStatus.status === "in_progress" &&
									tournamentStatus.current_match &&
									user?.user_id &&
									(tournamentStatus.current_match.player1?.id ===
										user.user_id.toString() ||
										tournamentStatus.current_match.player2?.id ===
											user.user_id.toString()) && (
										<button
											onClick={handleReadyClick}
											disabled={!isConnected || isReady}
											className={`w-full px-6 py-3 text-xl font-bold rounded-lg transition-all duration-200 orbitron-400 ${
												!isConnected || isReady
													? "bg-gray-600 text-gray-400 cursor-not-allowed"
													: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105"
											}`}
										>
											{isReady ? "READY SENT!" : "READY FOR MATCH"}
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
