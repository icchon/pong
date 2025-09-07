import { useState, useEffect, useContext, useMemo, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { DuelLobby, DuelRender } from "../../features/duel-game/index";
import { useWebSocket, useWebSocketMessage } from "../../shared/ws";
import type { GameRenderData, GameStartData, GameEndData } from "@pong/shared/types/game";

const Duel = () => {
	const navigate = useNavigate();
	const location = useLocation();
	const auth = useContext(AuthContext);
	const [renderingState, setRenderState] = useState<"lobby" | "playing">("lobby");
	const [gameData, setGameData] = useState<GameRenderData | null>(null);

	const roomId = location.state?.gameSession?.roomId;
	const passedAccessToken = location.state?.accessToken;
	const accessToken = passedAccessToken || auth.accessToken;

	const wsUrl = useMemo(() => {
		if (!roomId || !accessToken) return undefined;
		const url = new URL(`wss://${window.location.host}/api/ws`);
		url.searchParams.set("roomId", roomId);
		url.searchParams.set("token", accessToken);
		return url.toString();
	}, [roomId, accessToken]);

	const { connect, disconnect, send } = useWebSocket(wsUrl, {
		autoConnect: false,
	});

	// useRef to hold the latest connect and disconnect functions
	const connectRef = useRef(connect);
	connectRef.current = connect;
	const disconnectRef = useRef(disconnect);
	disconnectRef.current = disconnect;

	useEffect(() => {
		if (wsUrl) {
			connectRef.current();
		}
		return () => {
			disconnectRef.current();
		};
	}, [wsUrl]);

	// 認証されていない場合はホームにリダイレクト
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	// Listen for game start message
	useWebSocketMessage<GameStartData>("game.start", (data) => {
		console.log("[Duel Page] Game started:", data);
		setRenderState("playing");
	});

	// Listen for game render updates
	useWebSocketMessage<GameRenderData>("game.render", (data) => {
		// console.log("[Duel Page] Game render update:", data);
		setGameData(data);
	});

	// Listen for game end message
	useWebSocketMessage<GameEndData>("game.end", (data) => {
		console.log("[Duel Page] Game ended:", data);
		
		setRenderState("lobby"); // Or a specific 'game over' state
	});

	// wsで受け取ったtypeに応じてレンダリング状態を更新
	const duelRendering = () => {
		switch (renderingState) {
			case "lobby":
				return <DuelLobby setRenderState={setRenderState} />;
			case "playing":
				return <DuelRender gameData={gameData} send={send} />;
			default:
				return null;
		}
	};
	return (
		<div className="flex flex-col justify-center items-center h-screen">{duelRendering()}</div>
	);
};

export default Duel;
