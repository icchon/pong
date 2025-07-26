import { AuthServiceOutputDTO } from './dto/AuthServiceOutPut.dto';

export type AuthProviderType = "google"; // | "github" | "42";
// u------n wakaran

export interface IAuthService {
    authenticate(provider: AuthProviderType, token: string): Promise<AuthServiceOutputDTO | null>;
}
