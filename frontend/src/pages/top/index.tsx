import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthByGoogle } from "../../features/auth-by-google";
import { AuthContext } from "../../app/index";
import { useWebSocket, useWebSocketMessage } from "../../shared/ws";
import { MenuContainer } from "../../widgets/menu-container";

const Home = () => {
	const navigate = useNavigate();
	const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
	const auth = useContext(AuthContext);
	const [wsMessage, setWsMessage] = useState("");

	const { isConnected, connect } = useWebSocket();

	// Listen for welcome messages
	useWebSocketMessage<{ message: string }>("welcome", (data) => {
		console.log("Welcome message received:", data);
		setWsMessage(data.message);
	});

	const handleOnlineMatchClick = () => {
		if (auth?.isAuthenticated) {
			navigate("/home");
		} else {
			setIsLoginPopupOpen(true);
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			{wsMessage && (
				<p className="text-white text-sm mb-4 max-w-md text-center">{wsMessage}</p>
			)}
			<div className="mb-2 flex items-center gap-2">
				<span className={`text-sm ${isConnected ? "text-green-400" : "text-red-400"}`}>
					WebSocket: {isConnected ? "Connected" : "Disconnected"}
				</span>
				{!isConnected && (
					<button
						onClick={() => connect()}
						className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
					>
						Connect
					</button>
				)}
			</div>
            {/* メインコンテンツ */}
            <MenuContainer
                title="PONG"
                buttons={[
                    { text: "LOCAL MATCH", onClick: () => alert("ローカル対戦未対応です") },
                    { text: "ONLINE MATCH", onClick: handleOnlineMatchClick },
                ]}
            />
            {/* ここまで */}
			{isLoginPopupOpen && <AuthByGoogle />}
		</div>
	);
};

export default Home;
