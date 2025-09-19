export interface StartMfaSetupInputDTO {
	userId: number;
	label: string;
	issuer?: string;
}

export interface StartMfaSetupOutputDTO {
	otpauth: string;
	qrDataUrl: string;
}

export interface VerifyMfaSetupInputDTO {
	userId: number;
	code: string;
	window?: number | [number, number];
}

export type VerifyMfaSetupResultDTO =
	| { ok: true }
	| {
			ok: false;
			reason: "InvalidFormat" | "NotInitialized" | "InvalidCode" | "TooManyAttempts";
			fails?: number;
	  };

export class MfaAlreadyEnabledError extends Error {
	constructor() {
		super("MFA already enabled");
		this.name = "MfaAlreadyEnabledError";
	}
}
