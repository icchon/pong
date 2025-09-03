import { Routes, Route } from "react-router-dom";
import "./App.css";
import Home from "../pages/top/index";
import OnlineMain from "../pages/online-main/index";
import Duel from "../pages/duel/index";
import { Layout } from "../widgets/layout";
import Tournament from "../pages/tournament/index";

import { AuthContext } from "./model/AuthContext"; //test
import { useContext, useEffect } from "react";
import { useWebSocket, useWebSocketMessage } from "../shared/ws/model/useWebSocket";

// グローバルなroom.statusメッセージバッファ
type RoomStatusData = {
	players?: Player[];
	[key: string]: unknown;
};

type Player = {
	id: string;
	name: string;
};

const roomStatusBuffer = { latest: null as RoomStatusData | null };

function App() {
	const { authFetch } = useContext(AuthContext);

	// Global WebSocket connection
	const { connect } = useWebSocket();

	// Global room.status handler that buffers messages
	useWebSocketMessage("room.status", (data: RoomStatusData) => {
		roomStatusBuffer.latest = data;

		// Dispatch custom event for components to listen
		window.dispatchEvent(new CustomEvent("room.status.buffered", { detail: data }));
	});

	useEffect(() => {
		// Establish WebSocket connection early
		connect();

		// Make the buffer accessible globally
		(window as typeof window & { roomStatusBuffer: typeof roomStatusBuffer }).roomStatusBuffer =
			roomStatusBuffer;
		(async () => {
			try {
				const res = await authFetch("/api/auth/me");
				const { userId } = await res.json();
				console.log("認証チェック userId:", userId);
			} catch (error) {
				console.error("認証チェック失敗:", error);
			}
		})();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [authFetch]);

	return (
		<>
			<main className="p-4">
				<Routes>
					<Route element={<Layout />}>
						<Route path="/" element={<Home />} />
						<Route path="/home" element={<OnlineMain />} />
						<Route path="/duel" element={<Duel />} />
						<Route path="/tournament" element={<Tournament />} />
					</Route>
				</Routes>
			</main>
		</>
	);
}

export default App;
