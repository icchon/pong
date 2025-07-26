export class User {
    constructor (
        public readonly user_id: number | null,
        public readonly identifier: string,// credential?
        public readonly name: string | null,
        public readonly auth_type: string = "default" // default, google, github, 42, etc.
    ) {}
}
