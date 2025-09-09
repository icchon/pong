import { useState, useContext } from "react";
import { useWebSocketMessage } from "../../../shared/ws/model/useWebSocket";
import { AuthContext } from "../../../app/index";
import type { RoomStatusData } from "../../../../../shared/types/room";

type Player = {
	id: string;
	name: string;
	ready: boolean;
};


type UseDuelLobbyReturn = {
	opponent: Player | undefined;
	currentUser: Player | undefined;
};

export const useDuelLobby = (): UseDuelLobbyReturn => {
	const auth = useContext(AuthContext);
	const [players, setPlayers] = useState<Player[]>([]);

	// room.statusメッセージを直接受信
	useWebSocketMessage<RoomStatusData>("room.status", (data) => {
		// データが存在し、playersが配列の場合は更新
		if (data && data.players && Array.isArray(data.players)) {
			const playersArray = data.players as Player[];
			setPlayers(playersArray);
		} else {
			// 無効なデータの場合は空配列にリセット
			setPlayers([]);
		}
	});

	// 対戦相手を取得（自分以外のプレイヤー）
	const opponent = players.find(
		(player: Player) => player.id !== auth?.user?.user_id?.toString()
	);

	// 自分を取得
	const currentUser = players.find(
		(player: Player) => player.id === auth?.user?.user_id?.toString()
	);

	return {
		opponent,
		currentUser,
	};
};
