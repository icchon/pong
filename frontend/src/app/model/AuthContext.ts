import { createContext } from "react";
import type { AuthContextType } from "./types";

export const AuthContext = createContext<AuthContextType>({
    isAuthenticated: false,
    user: null,
    friends: [],
    login: () => {},
    logout: () => {},
});