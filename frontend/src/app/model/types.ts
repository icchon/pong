import type { UserData } from "@pong/shared/types/userData"

export interface User extends UserData {}

export type Friend = User;

export type Session = {
	accessToken: string;
	user: User;
};

export type AuthContextType = {
	isAuthenticated: boolean;
	user: User | null;
	logout: () => Promise<void>;
	setSession: (session: Session) => void;
	authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
};
