export class User {
    constructor (
        public readonly user_id: number | null,
        public readonly identifier: string,// credential?
        public readonly nickname: string | null,
    ) {}
}
