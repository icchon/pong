// import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App.tsx";
import "./app/style.css";
import { APIAuthProvider } from "./app/model/AuthContext.tsx";
import { WebSocketProvider } from "./shared/ws";

createRoot(document.getElementById("root")!).render(
	// Websocket通信のためコメントアウト(prodでは問題ないので、あくまで開発の時だけ)
	// <StrictMode>
	<BrowserRouter>
		<APIAuthProvider>
			<WebSocketProvider>
				<App />
			</WebSocketProvider>
		</APIAuthProvider>
	</BrowserRouter>
	// </StrictMode>
);

// <APIAuthProvider>
// 	<BrowserRouter>
// 		<WebSocketProvider>
// 			<App />
// 		</WebSocketProvider>
// 	</BrowserRouter>
// </APIAuthProvider>
