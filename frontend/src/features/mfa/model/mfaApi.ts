import { type AuthContextType } from "../../../app";
import { MfaError, type SetupStartResponse, type VerifyResult } from "./types";

async function readError(res: Response) {
	try {
		const body = await res.json();
		return body?.error || `HTTP ${res.status}`;
	} catch {
		return `HTTP ${res.status}`;
	}
}

export async function startMfaSetup(
	authFetch: AuthContextType["authFetch"]
): Promise<SetupStartResponse> {
	const res = await authFetch("/api/mfa/setup/start", {
		method: "POST",
	});
	if (!res.ok) {
		throw new MfaError(await readError(res), res.status);
	}
	return res.json();
}

export async function verifyMfaSetup(
	authFetch: AuthContextType["authFetch"],
	code: string
): Promise<VerifyResult> {
	const res = await authFetch("/api/mfa/setup/verify", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ code }),
	});
	if (!res.ok) {
		throw new MfaError(await readError(res), res.status);
	}
	return res.json();
}

export async function verifyMfaCode(
	authFetch: AuthContextType["authFetch"],
	code: string,
	purpose: string
): Promise<{ mfaToken: string; expiresIn: number }> {
	const res = await authFetch("/api/mfa/verify", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ code, purpose }),
	});
	if (!res.ok) {
		throw new MfaError(await readError(res), res.status);
	}
	return res.json();
}
