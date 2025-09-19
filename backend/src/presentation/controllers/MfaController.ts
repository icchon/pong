import { FastifyRequest, FastifyReply } from "fastify";
import { MfaSetupService } from "../../application/services/auth/MfaSetupService";
import { StartMfaSetup } from "../../application/usecases/auth/StartMfaSetup";
import { VerifyMfaSetup } from "../../application/usecases/auth/VerifyMfaSetup";
import { VerifyMfaAndIssueToken } from "../../application/usecases/auth/VerifyMfaAndIssueToken";
import {
	InvalidMfaCodeError,
	MfaNotEnabledError,
	TooManyAttemptsError,
} from "../../domain/errors/mfa";
import { MfaAlreadyEnabledError } from "../../application/usecases/auth/dto/MfaSetup.dto";

type JwtUser = { userId: number; identifier?: string };
type JwtPayload = { userId: number };

export class MfaController {
	constructor(
		private readonly startMfaSetup: StartMfaSetup,
		private readonly verifyMfaSetup: VerifyMfaSetup,
		private readonly verifyMfaAndIssueToken: VerifyMfaAndIssueToken
	) {}

	async handleSetupStart(req: FastifyRequest, rep: FastifyReply) {
		try {
			const user = req.user as JwtUser | undefined;
			req.log.info({ userId: user?.userId }, "Debug MFA setup called");
			if (!user?.userId) {
				return rep.code(401).send({ error: "Unauthorized" });
			}
			const label = user.identifier ?? String(user.userId);
			const out = await this.startMfaSetup.execute({ userId: user.userId, label });
			return rep.send(out);
		} catch (error) {
			if (error instanceof MfaAlreadyEnabledError) {
				return rep.code(409).send({ error: error.message });
			}
			req.log.error(error);
			return rep.code(500).send({ error: "Internal Server error" });
		}
	}

	async handleSetupVerify(req: FastifyRequest<{ Body: { code: string } }>, rep: FastifyReply) {
		try {
			const user = req.user as JwtUser | undefined;
			if (!user?.userId) {
				return rep.code(401).send({ error: "Unauthorized" });
			}
			const { code } = req.body;

			const result = await this.verifyMfaSetup.execute({ userId: user.userId, code });

			if (!result.ok) {
				switch (result.reason) {
					case "InvalidFormat":
						return rep.code(400).send({ error: "Invalid code format" });
					case "NotInitialized":
						return rep.code(400).send({ error: "MFA not initialized" });
					case "InvalidCode":
						return rep.code(400).send({ error: "Invalid code" });
					case "TooManyAttempts":
						return rep.code(429).send({ error: "Too many attempts" });
				}
			}
			return rep.send({ enabled: true });
		} catch (error) {
			req.log.error(error);
			return rep.code(500).send({ error: "Internal Server error" });
		}
	}
	// 6桁コードを検証して用途限定mfaTokenを返す
	async handleVerify(
		req: FastifyRequest<{ Body: { code: string; purpose: string } }>,
		rep: FastifyReply
	) {
		const user = req.user as JwtPayload | undefined;
		if (!user?.userId) {
			return rep.code(401).send({ error: "Unauthorized" });
		}

		const { code, purpose } = req.body;
		if (!/^\d{6}$/.test(code)) {
			return rep.code(400).send({ error: "Invalid code" });
		}

		try {
			const out = await this.verifyMfaAndIssueToken.execute(
				{
					userId: user.userId,
					code,
					purpose,
				},
				req.server.jwt
			);
			return rep.code(200).send({ mfaToken: out.mfaToken, expiresIn: out.expiresInsec });
		} catch (error) {
			if (error instanceof MfaNotEnabledError)
				return rep.code(400).send({ error: error.message });
			if (error instanceof InvalidMfaCodeError)
				return rep.code(400).send({ error: error.message });
			if (error instanceof TooManyAttemptsError)
				return rep.code(429).send({ error: error.message });
			req.log.error(error);
			return rep.code(500).send({ error: "Internal Server Error" });
		}
	}
}
