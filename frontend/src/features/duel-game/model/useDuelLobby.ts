import { useState, useEffect, useCallback, useContext } from "react";
import { useWebSocket } from "../../../shared/ws/model/useWebSocket";
import { AuthContext } from "../../../app/index";

type Player = {
	id: string;
	name: string;
};

type RoomStatusData = {
	players?: Player[];
	[key: string]: unknown;
};

type WindowWithBuffer = Window & {
	roomStatusBuffer?: {
		latest: RoomStatusData | null;
	};
};

type UseDuelLobbyReturn = {
	opponent: Player | undefined;
};

export const useDuelLobby = (): UseDuelLobbyReturn => {
	const auth = useContext(AuthContext);
	const [players, setPlayers] = useState<Player[]>([]);

	// WebSocket接続を管理
	useWebSocket();

	// room.statusメッセージを受信
	const handleRoomStatus = useCallback((data: RoomStatusData) => {
		if (data.players) {
			setPlayers(data.players);
		}
	}, []);

	useEffect(() => {
		// Check for buffered room.status message on mount
		const buffer = (window as WindowWithBuffer).roomStatusBuffer;
		if (buffer?.latest) {
			handleRoomStatus(buffer.latest);
			// Clear buffer after processing
			buffer.latest = null;
		}

		// Listen for real-time room.status messages
		const handleBufferedMessage = (event: CustomEvent) => {
			handleRoomStatus(event.detail);
		};

		window.addEventListener("room.status.buffered", handleBufferedMessage as EventListener);

		return () => {
			window.removeEventListener(
				"room.status.buffered",
				handleBufferedMessage as EventListener
			);
		};
	}, [handleRoomStatus]);

	// 対戦相手を取得（自分以外のプレイヤー）
	const opponent = players.find(
		(player: Player) => player.id !== auth?.user?.user_id?.toString()
	);

	return {
		opponent,
	};
};
