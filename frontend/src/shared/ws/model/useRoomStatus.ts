import { useWebSocketMessage } from "./useWebSocket";
import type { RoomStatusData } from "../../../../../shared/types/room";

type WindowWithBuffer = Window & {
	roomStatusBuffer?: {
		latest: RoomStatusData | null;
	};
};

const roomStatusBuffer = { latest: null as RoomStatusData | null };

// グローバルバッファをwindowに設定
(window as WindowWithBuffer).roomStatusBuffer = roomStatusBuffer;

export const useRoomStatus = () => {
	// メッセージをバッファするグローバルroom.statusハンドラー
	useWebSocketMessage("room.status", (data: RoomStatusData) => {
		roomStatusBuffer.latest = data;

		// コンポーネントがリッスンするためのカスタムイベントを発行
		window.dispatchEvent(new CustomEvent("room.status.buffered", { detail: data }));
	});

	return {
		getBufferedRoomStatus: () => roomStatusBuffer.latest,
		clearBuffer: () => {
			roomStatusBuffer.latest = null;
		},
	};
};
