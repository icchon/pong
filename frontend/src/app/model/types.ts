export type User = {
    id: number;
    nickname: string;
    email: string;
    statsUrl: string;
}

export type Friend = User

export type Session = {
    accessToken: string;
    user: User;
    friends: Friend[];
};

export type AuthContextType = {
  isAuthenticated: boolean;
  user: User | null;
  friends: Friend[];
  logout: () => void;
  setSession: (session: Session) => void;
  authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
};
