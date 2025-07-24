export class FindOrCreateUserDTO {
    constructor(
        public readonly identifier: string,
        public readonly nickname: string | null,
        // public readonly icon: string | null
    ) {}
}
