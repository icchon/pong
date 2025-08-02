import { AuthServiceOutputDTO } from "../../application/services/dto/AuthServiceOutPut.dto";
import { AuthProviderType } from "../../application/services/IAuthService";

// token を検証して、外部プロバイダーのユーザー情報を返す
export interface IAuthProvider {
    verify(token: string): Promise<AuthProviderPayloadDTO | null>;
    // verify(token: string): Promise<AuthServiceOutputDTO | null>;
}

// 外部プロバイダーから返ってくるペイロードの型
export interface AuthProviderPayloadDTO {
    provider: AuthProviderType;
    identifier: string;
    displayName: string;
}
