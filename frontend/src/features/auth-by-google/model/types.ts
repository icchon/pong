import type { User } from "../../../app";

export interface AuthResult {
    needsNickname: boolean;
    accessToken: string;
    user: User;
}