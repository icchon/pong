import { createContext, useContext } from "react";
import type { WebSocketState } from "./types";
import { emptyWebSocketState } from "./types";

export const WebSocketContext = createContext<{
    state: WebSocketState;
    setState: (state: Partial<WebSocketState>) => void;
}>({
    state: emptyWebSocketState,
    setState: () => {},
});

export const useWebSocketStore = () => {
    const context = useContext(WebSocketContext);
    if (!context) {
        throw new Error("useWebSocketStore must be used within WebSocketProvider");
    }
    return context;
};