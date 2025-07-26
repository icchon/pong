import { IAuthService, AuthProviderType } from "./IAuthService";
import { IUserRepository } from "../../domain/repositories/IUserRepository";
import { AuthServiceOutputDTO } from './dto/AuthServiceOutPut.dto';
import { IAuthProvider } from "../../infrastructure/externalApi/IAuthProvider"; // u------n
import { FindOrCreateUserDTO } from "../usecases/user/dto/FindOrCreateUserFromOAuth.dto";
import { FindOrCreateUser } from "../usecases/user/FindOrCreateUser";
import { User } from "../../domain/entities/User";

export class AuthService implements IAuthService {
    private findOrCreateUser: FindOrCreateUser;

    constructor(
        private userRepository: IUserRepository,
        private authProviders: Record<AuthProviderType, IAuthProvider>
    ) {
        this.findOrCreateUser = new FindOrCreateUser(userRepository);
    }

    public async authenticate(provider: AuthProviderType, token: string): Promise<AuthServiceOutputDTO> {
        const authProvider = this.authProviders[provider];
        if (!authProvider) {
            throw new Error(`Unsupported auth provider: ${provider}`);
        }

        const userPayload: AuthServiceOutputDTO | null = await authProvider.verify(token);
        
        const dto: FindOrCreateUserDTO = {
            identifier: userPayload?.identifier || "",
            nickname: userPayload?.displayName || "",
        };
        try {
            const user: User = await this.findOrCreateUser.execute(dto);
            return {
                provider: userPayload?.provider || "google",
                identifier: user.identifier,
                displayName: user.name || "",
                // avatarUrl: userPayload?.avatarUrl || null,
            };
        } catch (error) {
            console.error("Error finding or creating user:", error);
            throw new Error("User authentication failed");
        }
    }
}