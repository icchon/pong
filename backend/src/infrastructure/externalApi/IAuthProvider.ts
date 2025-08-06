import { AuthProviderType } from "../../application/services/IAuthService";

// token を検証して、外部プロバイダーのユーザー情報を返す
export interface IAuthProvider {
    verify(token: string): Promise<AuthProviderPayloadDTO | null>;
}

// 外部プロバイダーから返ってくるペイロードの型
export interface AuthProviderPayloadDTO {
    provider: AuthProviderType;
    identifier: string;
    displayName: string;
}
