import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { authenticator } from "otplib";
import QRCode from "qrcode";

export type StartMfaSetupInput = {
    userId: number;
    label: string;
    issuer?: string;
}

export type StartMfaSetupOutput = {
    otpauth: string;
    qrDataUrl: string;
};

export class StartMfaSetup {
    constructor(
        private readonly mfaRepository: IMfaRepository,
        private readonly defaultIssuer = "Pong"
    ) {}

    async execute(input: StartMfaSetupInput): Promise<StartMfaSetupOutput> {
        const { userId, label, issuer = this.defaultIssuer } = input;
        
        const secret = authenticator.generateSecret();

        const otpauth = authenticator.keyuri(label, issuer, secret);
        // DB保存
        await this.mfaRepository.saveSecret(userId, secret);
        // QRをDataURLで生成
        const qrDataUrl = await QRCode.toDataURL(otpauth);

        return { otpauth, qrDataUrl};
    }
}