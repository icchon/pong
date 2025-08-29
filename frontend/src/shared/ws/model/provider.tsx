import { useState } from "react";
import type { ReactNode } from "react";
import { WebSocketContext } from "./store";
import type { WebSocketState } from "./types";
import { emptyWebSocketState } from "./types";

type Props = { children: ReactNode };

export function WebSocketProvider({ children }: Props) {
    const [state, setStateInternal] = useState<WebSocketState>(emptyWebSocketState);

    const setState = (newState: Partial<WebSocketState>) => {
        setStateInternal((prev: WebSocketState) => ({ ...prev, ...newState }));
    };

    return (
        <WebSocketContext.Provider value={{ state, setState }}>
            {children}
        </WebSocketContext.Provider>
    );
}