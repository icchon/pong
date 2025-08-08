import { FastifyRequest, FastifyReply } from "fastify";
import { ISessionRepository } from "../../domain/repositories/ISessionRepository";

export class AuthController {
  constructor(
    private sessionRepository: ISessionRepository
  ) {}
  // APIリクエスト後の認証回りの確認のためのテスト実装
  // GET /api/auth/me JWTペイロードからuserIdを返すだけ
  async getMe(req: FastifyRequest, rep: FastifyReply) {
    const { userId } = req.user as { userId: number };
    return rep.send({ userId });
  }
  // ↑確認に使ってください！

  // リフレッシュトークンの確認とアクセストークン再発行
  async handleRefresh(req: FastifyRequest, rep: FastifyReply) {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        return rep.code(401).send({ error: "No refresh Token" });
      }
      
      const session = await this.sessionRepository.findByRefreshToken(refreshToken);
      if (!session) {
        return rep.code(401).send({ error: "Invalid session" });
      }
      // 有効期限切れチェック
      const now = new Date();
      if (session.expiresAt <= now) {
        await this.sessionRepository.deleteSessionById(session.id);
        return rep.code(401).send({ error: "Refresh token expired" });
      }

      const accessToken = req.server.jwt.sign(
        { userId: session.user_id },
        { expiresIn: "30m" }
      );
      return rep.send({ accessToken });
    } catch (error) {
      rep.code(500).send({ error: "Refresh faild "});
    }
  }

  // セッション削除＋クッキー消去
  async handleLogout(req: FastifyRequest, rep: FastifyReply) {
    try {
      const sessionId = req.cookies.sessionId;
      if (sessionId){
        // DBからセッションを削除
        await this.sessionRepository.deleteSessionById(sessionId);
      }
      rep.setCookie("refreshToken", "", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/",
        maxAge: 0,
      })
      .code(200)
      .send({ ok: true });
    } catch (error) {
      rep.code(500).send({ error: "Logout faild "});
    }
  }
}