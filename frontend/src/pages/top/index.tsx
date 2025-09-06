import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Title } from "../../shared/ui/Title";
import { Button } from "../../shared/ui/Button";
import { AuthByGoogle } from "../../features/auth-by-google";
import { AuthContext } from "../../app/index";

const Home = () => {
	const navigate = useNavigate();
	const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
	const auth = useContext(AuthContext);

	const handleOnlineMatchClick = () => {
		if (auth?.isAuthenticated) {
			navigate("/home");
		} else {
			setIsLoginPopupOpen(true);
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
<<<<<<< HEAD
			{wsMessage && (
				<p className="text-white text-sm mb-4 max-w-md text-center">{wsMessage}</p>
			)}
			<div className="mb-2 flex items-center gap-2">
				<span className={`text-sm ${isConnected ? "text-green-400" : "text-red-400"}`}>
					WebSocket: {isConnected ? "Connected" : "Disconnected"}
				</span>
				{!isConnected && (
					<button
						onClick={() => connect('wss://localhost:8080/api/ws/test')}
						className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
					>
						Connect
					</button>
				)}
			</div>
=======
>>>>>>> 91-DuelWSconnection
			<Title text="超越Pong" variant="primary" />
			<div className="flex flex-col space-y-4 mt-8">
				<Button text="ローカル対戦" onClick={() => alert("ローカル対戦未対応です")} />
				<Button text="オンライン対戦" onClick={handleOnlineMatchClick} />
			</div>
			{isLoginPopupOpen && <AuthByGoogle />}
		</div>
	);
};

export default Home;
