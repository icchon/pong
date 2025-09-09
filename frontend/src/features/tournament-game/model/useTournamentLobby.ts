import { useState, useEffect, useCallback, useContext } from "react";
import { useWebSocket, useWebSocketMessage } from "../../../shared/ws/model/useWebSocket";
import { AuthContext } from "../../../app/index";
import type { RoomStatusData } from "../../../../../shared/types/room";
import type { TournamentStatusData, TournamentStartData } from "../../../../../shared/types/tournament";

type Player = {
	id: string;
	name: string;
	ready?: boolean;
	isCurrent?: boolean;
};

type TournamentPlayer = {
	id: string;
	index?: number;
	name: string;
	eliminated: boolean;
	history?: {
		round: number;
		opponent_id: string;
		opponent_name: string;
		score: number;
		eliminated: boolean;
	}[];
};

type UseTournamentLobbyReturn = {
	players: Player[];
	tournamentPlayers: TournamentPlayer[];
	currentDuel: { id: string; name: string }[];
	duelOngoing: boolean;
	tournamentStarted: boolean;
	startTournament: (roomId: string) => void;
};

export const useTournamentLobby = (roomId?: string): UseTournamentLobbyReturn => {
	const auth = useContext(AuthContext);
	const [players, setPlayers] = useState<Player[]>([]);
	const [tournamentPlayers, setTournamentPlayers] = useState<TournamentPlayer[]>([]);
	const [currentDuel, setCurrentDuel] = useState<{ id: string; name: string }[]>([]);
	const [duelOngoing, setDuelOngoing] = useState(false);
	const [tournamentStarted, setTournamentStarted] = useState(false);

	// WebSocket接続を管理
	const { send } = useWebSocket();

	// room.statusメッセージを受信（ロビー段階）
	const handleRoomStatus = useCallback((data: RoomStatusData) => {
		console.log("Received room.status for room:", roomId, data);
		if (data.players) {
			// 現在のユーザーを特定してプレイヤー情報を設定
			const currentUserId = auth?.user?.user_id?.toString();
			setPlayers(data.players.map(p => ({ 
				...p, 
				ready: true,
				// 現在のユーザーかどうかマーク
				isCurrent: p.id === currentUserId
			})));
		}
	}, [roomId, auth?.user?.user_id]);

	// tournament.statusメッセージを受信（トーナメント進行中）
	const handleTournamentStatus = useCallback((data: TournamentStatusData) => {
		console.log("Received tournament.status:", data);
		setTournamentPlayers(data.players);
		setCurrentDuel(data.duel);
		setDuelOngoing(data.duel_ongoing);
		setTournamentStarted(true);
	}, []);

	// tournament.startメッセージを受信（トーナメント開始通知）
	const handleTournamentStart = useCallback((data: TournamentStartData) => {
		console.log("Received tournament.start:", data);
		setTournamentStarted(true);
		// プレイヤーリストを更新
		if (data.participants) {
			setPlayers(data.participants.map(p => ({ ...p, ready: true })));
		}
	}, []);

	// WebSocketメッセージハンドラーを登録
	useWebSocketMessage("room.status", handleRoomStatus);
	useWebSocketMessage("tournament.status", handleTournamentStatus);
	useWebSocketMessage("tournament.start", handleTournamentStart);

	// トーナメント開始関数
	const startTournament = useCallback((tournamentRoomId: string) => {
		if (!send) {
			console.error("WebSocket not connected");
			return;
		}

		console.log("Requesting tournament start for room:", tournamentRoomId);
		send({
			type: "tournament.request_start",
			data: { roomId: tournamentRoomId }
		});
	}, [send]);

	// 初期化処理
	useEffect(() => {
		// バッファされたメッセージをチェック
		const buffer = (window as any).roomStatusBuffer;
		if (buffer?.latest) {
			handleRoomStatus(buffer.latest);
			buffer.latest = null;
		}

		// リアルタイムメッセージ用のイベントリスナー
		const handleBufferedRoomMessage = (event: CustomEvent) => {
			handleRoomStatus(event.detail);
		};

		const handleBufferedTournamentMessage = (event: CustomEvent) => {
			handleTournamentStatus(event.detail);
		};

		window.addEventListener("room.status.buffered", handleBufferedRoomMessage as EventListener);
		window.addEventListener("tournament.status.buffered", handleBufferedTournamentMessage as EventListener);

		return () => {
			window.removeEventListener("room.status.buffered", handleBufferedRoomMessage as EventListener);
			window.removeEventListener("tournament.status.buffered", handleBufferedTournamentMessage as EventListener);
		};
	}, [handleRoomStatus, handleTournamentStatus]);

	return {
		players,
		tournamentPlayers,
		currentDuel,
		duelOngoing,
		tournamentStarted,
		startTournament,
	};
};