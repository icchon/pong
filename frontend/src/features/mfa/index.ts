export type MfaSetupStartRes = {
	otpauth: string;
	qrDataUrl?: string;
};

export { MfaSetup } from "./ui/MfaSetup";
export { useMfaSetup } from "./model/useMfaSetup";
export * from "./model/types";
