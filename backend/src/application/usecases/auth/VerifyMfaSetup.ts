import { IMfaRepository } from "../../../domain/repositories/IMfaRepository";
import { authenticator } from "otplib";
import { IUnitOfWork } from "../../IUnitOfWork";

export type VerifyMfaSetupInput = {
    userId: number;
    code: string;
    window?: [number, number];
};

export type VerifyMfaSetupResult = 
    | { ok: true }
    | { ok: false; reason: "InvalidFormat" | "NotInitialized" | "InvalidCode" | "TooManyAttempts"; fails?: number };

export class VerifyMfaSetup {
    constructor(
        private readonly mfaRepository: IMfaRepository,
        private readonly uow: IUnitOfWork,
        private readonly defaultWindow: [number, number] = [1, 1],
    ) {}

    async execute(input: VerifyMfaSetupInput): Promise<VerifyMfaSetupResult> {
        const { userId, code, window = this.defaultWindow } = input;

        if (!/^\d{6}$/.test(code)) {
            return { ok: false, reason: "InvalidFormat" };
        }

        const rec = await this.mfaRepository.getByUserId(userId);
        if (!rec || !rec.secret) {
            return { ok: false, reason: "NotInitialized" };
        }

        const auth = authenticator.clone();
        auth.options = { ...authenticator.options, window };

        const valid = auth.verify({ token: code, secret: rec.secret });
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
        } catch(error) {
            this.uow.rollback();
            throw error;
        }
        return { ok: true };
    }
}

