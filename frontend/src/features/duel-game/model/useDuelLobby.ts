import { useMemo } from "react";
import { useUser } from "../../../app/model/UserContext";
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

export const useDuelLobby = (roomStatus?: RoomStatusData | null): UseDuelLobbyReturn => {
	const { user } = useUser();
	
	// roomStatusプロパティからデータを計算
	const { players, ownerId, isRandom, gameSettings } = useMemo(() => {
		if (roomStatus && roomStatus.players && Array.isArray(roomStatus.players)) {
			const playersArray: Player[] = roomStatus.players.map((p) => ({
				id: p.id,
				name: p.name,
				ready: p.ready,
			}));
			return {
				players: playersArray,
				ownerId: roomStatus.ownerId,
				isRandom: roomStatus.isRandom || false,
				gameSettings: roomStatus.gameSettings,
			};
		}
		return {
			players: [],
			ownerId: undefined,
			isRandom: false,
			gameSettings: undefined,
		};
	}, [roomStatus]);

	// 対戦相手を取得（自分以外のプレイヤー）
	const opponent = players.find((player: Player) => player.id !== user?.user_id?.toString());

	// 自分を取得
	const currentUser = players.find((player: Player) => player.id === user?.user_id?.toString());

	return {
		opponent,
		currentUser,
		ownerId,
		isRandom,
		gameSettings,
	};
};
