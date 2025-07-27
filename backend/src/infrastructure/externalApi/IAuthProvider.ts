import { AuthServiceOutputDTO } from "../../application/services/dto/AuthServiceOutPut.dto";

export interface IAuthProvider {
    verify(token: string): Promise<AuthServiceOutputDTO | null>;
}