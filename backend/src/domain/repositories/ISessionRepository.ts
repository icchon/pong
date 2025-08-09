import { Session } from "../entities/Session";

// セッション管理
export interface ISessionRepository {
    /**
     * セッション情報を保存する
     */
    saveSession(sessionId: string, userId: number, refreshToken: string, expiresAt: Date): Promise<void>;
    /**
     * セッション情報を削除する
     */
    deleteSessionById(sessionId: string): Promise<void>;
    /**
     * セッション情報をリフレッシュトークンで検索する
     */
    findByRefreshToken(refreshToken: string): Promise<Session | null>;
}

