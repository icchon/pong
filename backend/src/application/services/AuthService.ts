import { IAuthService, AuthProviderType } from "./IAuthService";
import { IUserRepository } from "../../domain/repositories/IUserRepository";
import { AuthServiceOutputDTO, AppCredentialDTO } from "./dto/AuthServiceOutPut.dto";
import { IAuthProvider, AuthProviderPayloadDTO } from "../../infrastructure/externalApi/IAuthProvider";
import { FindOrCreateUserDTO } from "../usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { FindOrCreateUser } from "../usecases/user/FindOrCreateUser";
import { User } from "../../domain/entities/User";
import { JWT } from "@fastify/jwt";
import { v4 as uuidv4 } from "uuid";
import { add } from "date-fns";
import { ISessionRepository } from "../../domain/repositories/ISessionRepository";

export class AuthService implements IAuthService {
    private findOrCreateUser: FindOrCreateUser;

    constructor(
        private userRepository: IUserRepository,
        private sessionRepository: ISessionRepository,
        private authProviders: Record<AuthProviderType, IAuthProvider>,
        private jwt?: JWT
    ) {
        this.findOrCreateUser = new FindOrCreateUser(userRepository);
    }

    public initializeJwt(jwt: JWT)
    {
        this.jwt = jwt;
    }

    public async authenticate(provider: AuthProviderType, token: string): Promise<AppCredentialDTO> {
        if (!this.jwt)
            throw new Error("Internal Server Error");
        // google token認証
        const authProvider = this.authProviders[provider];
        if (!authProvider) {
            throw new Error(`Unsupported auth provider: ${provider}`);
        }
        const userPayload: AuthProviderPayloadDTO | null = await authProvider.verify(token);
        if (!userPayload) {
            throw new Error("Invalid external token")
        }

        // ユーザー検索 or 作成
        const dto: FindOrCreateUserDTO = {
            identifier: userPayload?.identifier || "",
            nickname: userPayload?.displayName || "",
        };

        try {
            const user: User = await this.findOrCreateUser.execute(dto);

            // アクセストークン(JWT)発行
            const accessToken = this.jwt.sign(
                { userId: user.user_id, identifier: user.identifier },
                { expiresIn: "30m" }
            );

            // リフレッシュトークン(JWT)発行
            const refreshToken = this.jwt.sign(
                { session: uuidv4() },
                { expiresIn: "7d" }
            )            
            
            // セッションIDとリフレッシュトークンを紐付けてDB保存
            const sessionId = uuidv4();
            const expiresAt = add(new Date(), { days: 7});
            await this.sessionRepository.saveSession(
                sessionId, user.user_id!, refreshToken, expiresAt
            );            

            // DBに保存
            // this.userRepository.saveAppToken(user.user_id!, appToken);
           
            // FEに返却
            return {
                // provider: userPayload?.provider || "google",
                identifier: user.identifier,
                displayName: user.name || "",
                accessToken,
                refreshToken
                // avatarUrl: userPayload?.avatarUrl || null,
            };
        } catch (error) {
            console.error("Error finding or creating user:", error);
            throw new Error("User authentication failed");
        }
    }
}