import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { authenticator } from "otplib";
import QRCode from "qrcode";

export class MfaSetupService {
  constructor(private mfaRepository: IMfaRepository) {}

  async start(userId: number, label: string): Promise<{ otpauth: string; qrDataUrl: string }> {
    // 新しいsecret作成
    const secret = authenticator.generateSecret();
    // DB保存(enabledは強制的に0)
    this.mfaRepository.saveSecret(userId, secret);
    // otpauth URL作成
    // issuerはアプリ名、labelは認証アプリに表示されるアカウント名
    const issuer = "Pong";
    const otpauth = authenticator.keyuri(label, issuer, secret);
    // QRコード生成
    const qrDataUrl = await QRCode.toDataURL(otpauth);
    return { otpauth, qrDataUrl };
  }
}