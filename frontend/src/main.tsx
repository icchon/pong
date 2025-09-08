import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App.tsx";
import "./app/style.css";
import { APIAuthProvider } from "./app/model/AuthContext.tsx";
import { WebSocketProvider } from "./shared/ws";

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<BrowserRouter>
			<APIAuthProvider>
				<WebSocketProvider>
					<App />
				</WebSocketProvider>
			</APIAuthProvider>
		</BrowserRouter>
	</StrictMode>
);
