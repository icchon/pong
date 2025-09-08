import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { IUnitOfWork } from "../../IUnitOfWork";
import { ITotpService } from "../../../domain/services/ITotpService";
import type { VerifyMfaSetupInputDTO, VerifyMfaSetupResultDTO } from "./dto/MfaSetup.dto";

export class VerifyMfaSetup {
	constructor(
		private readonly mfaRepository: IMfaRepository,
		private readonly uow: IUnitOfWork,
		private readonly totp: ITotpService,
		private readonly defaultWindow: [number, number] = [1, 1]
	) {}

	async execute(input: VerifyMfaSetupInputDTO): Promise<VerifyMfaSetupResultDTO> {
		const { userId, code, window = this.defaultWindow } = input;

		if (!/^\d{6}$/.test(code)) {
			return { ok: false, reason: "InvalidFormat" };
		}

		const rec = await this.mfaRepository.getByUserId(userId);
		if (!rec || !rec.secret) {
			return { ok: false, reason: "NotInitialized" };
		}

		const valid = this.totp.verify(code, rec.secret, {
			window: window ?? this.defaultWindow,
		});

		if (!valid) {
			const fails = await this.mfaRepository.incrementFailCount(userId);
			if (fails >= 5) {
				return { ok: false, reason: "TooManyAttempts", fails };
			}
			return { ok: false, reason: "InvalidCode", fails };
		}

		this.uow.begin();
		try {
			await this.mfaRepository.enable(userId);
			await this.mfaRepository.resetFailCount(userId);
			this.uow.commit();
		} catch (error) {
			this.uow.rollback();
			throw error;
		}
		return { ok: true };
	}
}
