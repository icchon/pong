export type User = {
    id: number;
    nickname: string;
    email: string;
    statsUrl: string;
}

export type Friend = {
    id: number;
    nickname: string;
    statsUrl: string;
}

export type AuthContextType = {
  isAuthenticated: boolean;
  user: User | null;
  friends: Friend[];
  login: () => void;
  logout: () => void;
};
