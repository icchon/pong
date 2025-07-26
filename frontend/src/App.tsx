import { Routes, Route } from "react-router-dom";
import "./App.css";
import Home from "./pages/top/index";
import OnlineMain from "./pages/online-main/index";
import Duel from "./pages/duel/index";
import { MainLayout } from "./widgets/layout/main-layout";
import Tournament from "./pages/tournament/index";

function App() {
	return (
		<>
			<main className="p-4">
				<Routes>
					<Route element={<MainLayout />}>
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
