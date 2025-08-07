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
};

export type AuthContextType = {
  isAuthenticated: boolean;
  user: User | null;
  logout: () => Promise<void>;
  setSession: (session: Session) => void;
  authFetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
};
