export type MfaRecord = {
	user_id: number;
	secret: string;
	enabled: boolean;
	verifiedAt: Date | null;
	failCount?: number;
};

export interface IMfaRepository {
	getByUserId(userId: number): Promise<MfaRecord | null>;
	saveSecret(userId: number, secret: string): Promise<void>;
	enable(userId: number): Promise<void>;
	resetFailCount(userId: number): Promise<void>;
	incrementFailCount(userId: number): Promise<number>;
}

// entitiesでクラスを定義してここでimportする
