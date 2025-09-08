export type VerifyMfaCommand = {
	userId: number;
	code: string;
	purpose: string;
};

export type VerifyMfaResult = {
	mfaToken: string;
	expiresInsec: number;
};
