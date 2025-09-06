export type SetupStartResponse = {
	otpauth: string;
	qrDataUrl: string;
};

export type VerifyResult = {
    enabled: boolean
};

export class MfaError extends Error {
    status?: number;
    constructor(message: string, status?: number) {
        super(message);
        this.name = "MfaError";
        this.status = status;
    }
}