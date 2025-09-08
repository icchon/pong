// MFAが利用可能状態ではない
export class MfaNotEnabledError extends Error {
	constructor() {
		super("MFA not enabled");
		this.name = "MfaNotEnabledError";
	}
}

// コードが無効
export class InvalidMfaCodeError extends Error {
	constructor() {
		super("Invalid code");
		this.name = "InvalidMfaCodeError";
	}
}

// 試行回数が上限を超えた
export class TooManyAttemptsError extends Error {
	constructor() {
		super("Too many attempts");
		this.name = "TooManyAttemptsError";
	}
}
