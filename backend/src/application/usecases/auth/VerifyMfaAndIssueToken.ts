import type { JWT } from "@fastify/jwt";
import { ITotpService } from "../../../domain/services/ITotpService";
import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { VerifyMfaCommand, VerifyMfaResult } from "./dto/VerifyMfaAndIssueToken.dto";
import {
	InvalidMfaCodeError,
	MfaNotEnabledError,
	TooManyAttemptsError,
} from "../../../domain/errors/mfa";

export class VerifyMfaAndIssueToken {
	constructor(
		private mfaRepository: IMfaRepository,
		// private jwt: JWT,
		private totp: ITotpService,
		private ttlSec: number = 300
	) {
		// if (!jwt || typeof jwt.sign !== "function") {
		//     throw new Error("[BOOT] fastify.jwt is not ready. Did you await server.ready() before injecting?");
		// }
	}
	// executeの引数でJWTを渡してみる
	async execute(cmd: VerifyMfaCommand, jwt: JWT): Promise<VerifyMfaResult> {
		if (!jwt || typeof jwt.sign !== "function") {
			throw new Error("[RUNTIME] fastify.jwt missing at execute()");
		}

		const rec = await this.mfaRepository.getByUserId(cmd.userId);
		if (!rec?.enabled || !rec.secret) {
			throw new MfaNotEnabledError();
		}

		// 検証
		const ok = this.totp.verify(cmd.code, rec.secret);
		if (!ok) {
			const fails = await this.mfaRepository.incrementFailCount(cmd.userId);
			if (fails >= 5) {
				throw new TooManyAttemptsError();
			}
			throw new InvalidMfaCodeError();
		}

		await this.mfaRepository.resetFailCount(cmd.userId);
		// 用途限定短命JWT発行
		const mfaToken = jwt.sign(
			{ sub: cmd.userId, purpose: cmd.purpose },
			{ expiresIn: `${this.ttlSec}s` }
		);

		return { mfaToken, expiresInsec: this.ttlSec };
	}
}
