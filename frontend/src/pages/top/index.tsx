import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Title } from "../../shared/ui/Title";
import { Button } from "../../shared/ui/Button";
import { AuthByGoogle } from "../../features/auth-by-google";
import { AuthContext } from "../../app/index";

const Home = () => {
	const navigate = useNavigate();
	const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
	const auth = useContext(AuthContext);
	const [wsMessage, setWsMessage] = useState("");

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("WebSocket connected");
    };
    ws.onmessage = (event) => {
      console.log(`Received message: ${event.data}`);
      setWsMessage(event.data);
    };
    ws.onclose = () => {
      console.log("WebSocket disconnected");
    };
    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      ws.close();
    };
  }, []);

	const handleOnlineMatchClick = () => {
		if (auth?.isAuthenticated) {
			navigate("/home");
		} else {
			setIsLoginPopupOpen(true);
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
		{wsMessage && <p className="text-white text-sm mb-4 max-w-md text-center">{wsMessage}</p>}
			<Title text="超越Pong" variant="primary" />
			<div className="flex flex-col space-y-4 mt-8">
				<Button
					text="ローカル対戦"
					onClick={() => alert("ローカル対戦未対応です")}
				/>
				<Button
					text="オンライン対戦"
					onClick={handleOnlineMatchClick}
				/>
			</div>
			{isLoginPopupOpen && (
				<AuthByGoogle />
			)}
		</div>
	);
};

export default Home;
