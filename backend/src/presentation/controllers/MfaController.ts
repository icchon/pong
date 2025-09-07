import { FastifyRequest, FastifyReply } from "fastify";
import { MfaSetupService } from "../../application/services/auth/MfaSetupService";
import { StartMfaSetup } from "../../application/usecases/auth/StartMfaSetup";
import { VerifyMfaSetup } from "../../application/usecases/auth/VerifyMfaSetup";

type JwtUser = { userId: number; identifier?: string };

export class MfaController {
	constructor(
		private readonly startMfaSetup: StartMfaSetup,
		private readonly verifyMfaSetup: VerifyMfaSetup
	) {}

	async handleSetupStart(req: FastifyRequest, rep: FastifyReply) {
		try {
			const user = req.user as JwtUser | undefined;
			if (!user?.userId) {
				return rep.code(401).send({ error: "Unauthorized" });
			}
			const label = user.identifier ?? String(user.userId);
			const out = await this.startMfaSetup.execute({ userId: user.userId, label });
			return rep.send(out);
		} catch (error) {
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
						return rep.code(400).send({ error: "Too many attempts" });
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

		const rec = await this.mfaRepository.getByUserId(user.userId);
		if (!rec?.enabled || !rec.secret) {
			return rep.code(400).send({ error: "MFA not enabled" });
		}

		const ok = authenticator.verify({ token: code, secret: rec.secret });
		if (!ok) {
			return rep.code(400).send({ error: "Invalid code" });
		}

		const mfaToken = req.server.jwt.sign({ sub: user.userId, purpose }, { expiresIn: "5m" });
		return rep.send({ mfaToken, expiresIn: 300 });
	}
}

// import { FastifyRequest, FastifyReply } from "fastify";
// import { MfaSetupService } from "../../application/services/auth/MfaSetupService";
// import { IMfaRepository } from "../../domain/repositories/IMfaRepository";
// import { authenticator } from "otplib";
// import { err } from "neverthrow";

// type JwtUser = { userId: number; identifier?: string };
// type JwtPayload = { userId: number };

// const OTP_WINDOW: [number, number] = [1, 1];

// export class MfaController {
// 	constructor(
// 		private mfaSetupService: MfaSetupService,
// 		private mfaRepository: IMfaRepository
// 	) {}

// 	async handleSetupStart(req: FastifyRequest, rep: FastifyReply) {
// 		try {
// 			// request.userにペイロードが入る
// 			const user = req.user as JwtUser | undefined;
// 			if (!user?.userId) {
// 				return rep.code(401).send({ error: "Unauthorized" });
// 			}
// 			const label = user.identifier ?? String(user.userId);

// 			const { otpauth, qrDataUrl } = await this.mfaSetupService.start(user.userId, label);
// 			return rep.send({ otpauth, qrDataUrl });
// 		} catch (error) {
// 			req.log.error(error);
// 			return rep.code(500).send({ error: "Internal Server error" });
// 		}
// 	}

// 	async handleSetupVerify(req: FastifyRequest<{ Body: { code: string } }>, rep: FastifyReply) {
// 		try {
// 			const user = req.user as JwtPayload | undefined;
// 			if (!user?.userId) {
// 				return rep.code(401).send({ error: "Unauthorized" });
// 			}

// 			// 6桁の数字のみ許可
// 			const { code } = req.body;
// 			if (!code || !/^\d{6}$/.test(code)) {
// 				return rep.code(400).send({ error: "Invalid code format" });
// 			}

// 			const rec = await this.mfaRepository.getByUserId(user.userId);
// 			if (!rec || !rec.secret) {
// 				return rep.code(400).send({ error: "MFA not initialized" });
// 			}

// 			// otplibデフォルト step=30s、algo=SHA1、digits=6
// 			const auth = authenticator.clone();
// 			auth.options = { ...authenticator.options, window: OTP_WINDOW };
// 			const ok = auth.verify({ token: code, secret: rec.secret! });

// 			if (!ok) {
// 				const fails = await this.mfaRepository.incrementFailCount(user.userId);
// 				// 連続失敗しすぎたらロックする？？
// 				if (fails >= 5) {
// 					return rep.code(429).send({ error: "Too many attempts" });
// 				}
// 				return rep.code(400).send({ error: "Invalid code" });
// 			}

// 			await this.mfaRepository.enable(user.userId);
// 			await this.mfaRepository.resetFailCount(user.userId);

// 			return rep.send({ enabled: true });
// 		} catch (error) {
// 			req.log.error(error);
// 			return rep.code(500).send({ error: "Internal Server error" });
// 		}
// 	}
// }
