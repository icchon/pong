import { AuthServiceOutputDTO } from './dto/AuthServiceOutPut.dto';

export interface IAuthService {
    verifyToken(token: string): Promise<AuthServiceOutputDTO | null>;
}
