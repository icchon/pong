export interface ITotpService {
	verify(code: string, secret: string, otps?: { window?: number | [number, number] }): boolean;
}
