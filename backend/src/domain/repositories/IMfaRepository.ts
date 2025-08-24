export type MfaRecord = {
  user_id: number;
  secret: string;
  enabled: boolean;
};

export interface IMfaRepository {
  getByUserId(userId: number): MfaRecord | null;
  saveSecret(userId: number, secret: string): void;
  enable(userId: number): void;
}

// entitiesでクラスを定義してここでimportする