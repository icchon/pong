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
	// Global room.status handler that buffers messages
	useWebSocketMessage("room.status", (data: RoomStatusData) => {
		roomStatusBuffer.latest = data;

		// Dispatch custom event for components to listen
		window.dispatchEvent(new CustomEvent("room.status.buffered", { detail: data }));
	});

	return {
		getBufferedRoomStatus: () => roomStatusBuffer.latest,
		clearBuffer: () => {
			roomStatusBuffer.latest = null;
		},
	};
};
