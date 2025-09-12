import type { UserData } from "@pong/shared/types/userData";

export type User = UserData;

export type Friend = User;

export type Session = {
	accessToken: string;
	// Sessionでuserを管理したくないので参照しない
	user: User;
};

export type AuthContextType = {
	isAuthenticated: boolean;
	user: User | null;
	accessToken: string | null;
	isInitialized: boolean;
	logout: () => Promise<void>;
	setSession: (session: Session) => void;
	authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
};
