import { useState, useContext } from "react";
import { useWebSocketMessage } from "../../../shared/ws/model/useWebSocket";
import { AuthContext } from "../../../app/index";
import type { RoomStatusData, GameSettingsData } from "../../../../../shared/types/room";

type Player = {
	id: string;
	name: string;
	ready: boolean;
};

type UseDuelLobbyReturn = {
	opponent: Player | undefined;
	currentUser: Player | undefined;
	ownerId: string | undefined;
	isRandom: boolean;
	gameSettings: GameSettingsData | undefined;
};

export const useDuelLobby = (): UseDuelLobbyReturn => {
	const auth = useContext(AuthContext);
	const [players, setPlayers] = useState<Player[]>([]);
	const [ownerId, setOwnerId] = useState<string | undefined>();
	const [isRandom, setIsRandom] = useState<boolean>(false);
	const [gameSettings, setGameSettings] = useState<GameSettingsData | undefined>();

	// room.statusメッセージを直接受信
	useWebSocketMessage<RoomStatusData>("room.status", (data: RoomStatusData | null) => {
		// データが存在し、playersが配列の場合は更新
		if (data && data.players && Array.isArray(data.players)) {
			const playersArray: Player[] = data.players.map((p) => ({
				id: p.id,
				name: p.name,
				ready: p.ready,
			}));
			setPlayers(playersArray);
			setOwnerId(data.ownerId);
			setIsRandom(data.isRandom || false);
			setGameSettings(data.gameSettings);
		} else {
			// 無効なデータの場合は空配列にリセット
			setPlayers([]);
			setOwnerId(undefined);
			setIsRandom(false);
			setGameSettings(undefined);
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
		ownerId,
		isRandom,
		gameSettings,
	};
};
