import { authenticator } from "otplib";
import { ITotpService } from "../../domain/services/ITotpService";

export class OtplibTotpService implements ITotpService {
	constructor(private defaultWindow: number | [number, number] = 1) {}

	verify(code: string, secret: string, otps?: { window?: number | [number, number] }): boolean {
		const auth = authenticator.clone();
		const window = otps?.window ?? this.defaultWindow;
		auth.options = { ...authenticator.options, window };
		return auth.verify({ token: code, secret });
	}
}
