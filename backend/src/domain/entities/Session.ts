export class Session {
    constructor(
      public readonly id: string,
      public readonly user_id: number | null,
      public readonly refreshToken: string,
      public readonly expiresAt: Date,
  ) {}
}