export type User = {
    user_id: number,
    name: string,
    created_at: Date,
    updated_at: Date,
    identifier: string
};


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
