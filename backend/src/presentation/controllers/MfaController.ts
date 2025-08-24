import { FastifyRequest, FastifyReply } from "fastify";
import { MfaSetupService } from "../../application/services/auth/MfaSetupService";
import { IMfaRepository } from "../../domain/repositories/IMfaRepository";
import { authenticator } from "otplib";

type JwtUser = { userId: number; identifier?: string };
type JwtPayload = { userId: number };

const OTP_WINDOW: [number, number] = [1, 1];

export class MfaController {
	constructor(
		private mfaSetupService: MfaSetupService,
		private mfaRepository: IMfaRepository
	) {}

	async handleSetupStart(req: FastifyRequest, rep: FastifyReply) {
		try {
			// request.userにペイロードが入る
			const user = (req as any).user as JwtUser | undefined;
			if (!user?.userId) {
				return rep.code(401).send({ error: "Unauthorized" });
			}
			const label = user.identifier ?? String(user.userId);

			const { otpauth, qrDataUrl } = await this.mfaSetupService.start(user.userId, label);
			return rep.send({ otpauth, qrDataUrl });
		} catch (error) {
			req.log.error(error);
			return rep.code(500).send({ error: "Internal Server error" });
		}
	}

	async handleSetupVerify(
    req: FastifyRequest<{ Body: { code: string } }>,
    rep: FastifyReply
  ) {
    // preHandler で authenticate 済み想定: request.user に JWT の payload が入る
    const user = (req as any).user as JwtPayload | undefined;
    if (!user?.userId) return rep.code(401).send({ error: "Unauthorized" });

    const { code } = req.body;
    if (!code || !/^\d{6}$/.test(code)) {
      return rep.code(400).send({ error: "Invalid code format" });
    }

    const rec = await this.mfaRepository.getByUserId(user.userId);
    if (!rec || !rec.secret) {
      return rep.code(400).send({ error: "MFA not initialized" });
    }

    // otplib のデフォルト step は 30s、algo=SHA1、digits=6
	const auth = authenticator.clone();
	auth.options = { ...authenticator.options, window: OTP_WINDOW };
    const ok = authenticator.verify({
		token: code, 
		secret: rec.secret!,
	});

    if (!ok) {
      const fails = await this.mfaRepository.incrementFailCount(user.userId);
      // 任意: 連続失敗しすぎたらロック
      if (fails >= 5) {
        return rep.code(429).send({ error: "Too many attempts" });
      }
      return rep.code(400).send({ error: "Invalid code" });
    }

    await this.mfaRepository.enable(user.userId);
    await this.mfaRepository.resetFailCount(user.userId);

    return rep.send({ enabled: true });
  }
}
