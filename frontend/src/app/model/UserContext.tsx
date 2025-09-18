import { createContext, useState, useContext, useCallback, useEffect } from "react";
import type { ReactNode } from "react";
import type { UserData } from "@pong/shared/types/userData";
import { useAuth } from "./AuthContext";
import { React } from "react";

interface UserContextType {
	user: UserData | null;
	isLoading: boolean;
	error: string | null;
	setUser: React.Dispatch<ReactNode.SetStateAction<UserData | null>>;
	refetchUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType>({
	user: null,
	isLoading: false,
	error: null,
	setUser: () => {
		throw new Error("UserProvider is missing");
	},
	refetchUser: async () => {},
});

interface Props {
	children: ReactNode;
}

export function UserProvider({ children }: Props) {
	const [user, setUser] = useState<UserData | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const { authFetch, isAuthenticated } = useAuth();

	const fetchUser = useCallback(async (): Promise<void> => {
		if (!isAuthenticated) {
			setUser(null);
			setError(null);
			return;
		}

		setIsLoading(true);
		setError(null);

		try {
			const response = await authFetch("/api/users/me");

			if (response.ok) {
				const userData: UserData = await response.json();
				setUser(userData);
			} else {
				throw new Error("Failed to fetch user data");
			}
		} catch (err) {
			console.error("Error fetching user data:", err);
			setError(err instanceof Error ? err.message : "Failed to fetch user data");
			setUser(null);
		} finally {
			setIsLoading(false);
		}
	}, [authFetch, isAuthenticated]);

	// 認証状態が変わったらユーザー情報を取得
	useEffect(() => {
		fetchUser();
	}, [fetchUser]);

	const value = {
		user,
		isLoading,
		error,
		setUser,
		refetchUser: fetchUser,
	};

	return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextType {
	const context = useContext(UserContext);
	if (!context) {
		throw new Error("useUser must be used within a UserProvider");
	}
	return context;
}
