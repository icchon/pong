import { User } from "../entities/User";

export interface ISessionRepository {
	// セッション管理
	saveSession(
		sessionId: string,
		userId: number,
		refreshToken: string,
		expiresAt: Date
	): Promise<void>;
}
