import { Routes, Route, Link } from "react-router-dom";
import "./App.css";
import Home from "./pages/Home";
import OnlineMain from "./pages/OnlineMain";
import Duel from "./pages/Duel";
import { MainLayout } from "./components/MainLayout";
import Tournament from "./pages/Tournament";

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
