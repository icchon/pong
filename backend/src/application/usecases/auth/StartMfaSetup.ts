import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { StartMfaSetupInputDTO, StartMfaSetupOutputDTO } from "./dto/MfaSetup.dto";

export class StartMfaSetup {
	constructor(
		private readonly mfaRepository: IMfaRepository,
		private readonly defaultIssuer = "Pong"
	) {}

	async execute(input: StartMfaSetupInputDTO): Promise<StartMfaSetupOutputDTO> {
		const { userId, label, issuer = this.defaultIssuer } = input;

		const secret = authenticator.generateSecret();

		const otpauth = authenticator.keyuri(label, issuer, secret);
		// DB保存
		await this.mfaRepository.saveSecret(userId, secret);
		// QRをDataURLで生成
		const qrDataUrl = await QRCode.toDataURL(otpauth);

		return { otpauth, qrDataUrl };
	}
}
