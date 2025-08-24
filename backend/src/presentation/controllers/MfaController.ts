import { FastifyRequest, FastifyReply } from "fastify";
import { MfaSetupService } from "../../application/services/auth/MfaSetupService";

type JwtUser = { userId: number; identifier?: string };

export class MfaController {
  constructor(private mfaSetupService: MfaSetupService) {}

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
}