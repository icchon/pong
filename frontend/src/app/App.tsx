import { Routes, Route } from "react-router-dom";
import "./App.css";
import Home from "../pages/top/index";
import OnlineMain from "../pages/online-main/index";
import Duel from "../pages/duel/index";
import { Layout } from "../widgets/layout";
import Tournament from "../pages/tournament/index";

import { AuthContext } from "./model/AuthContext"; //test
import { useContext, useEffect } from "react";
import { useRoomStatus } from "../shared/ws/model/useRoomStatus";

function App() {
	const { authFetch, isAuthenticated } = useContext(AuthContext);

	// Global room.status handler
	useRoomStatus();

	useEffect(() => {
		if (isAuthenticated) {
			(async () => {
				try {
					const res = await authFetch("/api/auth/me");
					const { userId } = await res.json();
					console.log("認証チェック userId:", userId);
				} catch (error) {
					console.error("認証チェック失敗:", error);
				}
			})();
		}
	}, [isAuthenticated, authFetch]);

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