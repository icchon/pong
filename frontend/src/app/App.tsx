import { Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import "./style.css";
import Home from "../pages/top/index";
import OnlineMain from "../pages/online-main/index";
import Duel from "../pages/duel/index";
import Local from "../pages/local/index";
import { Layout } from "../widgets/layout";
import Tournament from "../pages/tournament/index";
import { MfaSetup } from "../features/mfa";

import { UserProvider } from "./model/UserContext";
import { NicknameChange } from "../features/online-menu";

function App() {
	return (
		<UserProvider>
			<main className="min-h-screen">
				<Routes>
					<Route element={<Layout />}>
						<Route path="/" element={<Home />} />
						<Route path="/home" element={<OnlineMain />} />
						<Route path="/duel" element={<Duel />} />
						<Route path="/local" element={<Local />} />
						<Route path="/tournament" element={<Tournament />} />
						<Route path="/settings/security" element={<MfaSetup />} />
						<Route path="/settings/nickname" element={<NicknameChange />} />
						<Route path="*" element={<Navigate to="/" replace />} />
					</Route>
				</Routes>
			</main>
		</UserProvider>
	);
}

export default App;
