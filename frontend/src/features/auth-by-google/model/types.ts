import type { User } from "../../../app/model/types";

export interface AuthResult {
	needsNickname: boolean;
	accessToken: string;
	user: User;
}
