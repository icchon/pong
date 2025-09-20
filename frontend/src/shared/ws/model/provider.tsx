import { useState } from "react";
import type { ReactNode } from "react";
import { WebSocketContext } from "./store";
import type { WebSocketState } from "./types";
import { emptyWebSocketState } from "./types";

type Props = { children: ReactNode };

export function WebSocketProvider({ children }: Props) {
	const [state, setStateInternal] = useState<WebSocketState>(emptyWebSocketState);

	const setState = (newState: Partial<WebSocketState>) => {
		// console.log("[WebSocketProvider] setState called with:", newState);
		setStateInternal((prev: WebSocketState) => {
			const next = {
				...prev,
				...newState,
			};
			// console.log("[WebSocketProvider] State updated from:", prev, "to:", next);
			return next;
		});
	};

	// console.log("[WebSocketProvider] Rendering with state:", state);

	return (
		<WebSocketContext.Provider value={{ state, setState }}>
			{children}
		</WebSocketContext.Provider>
	);
}
