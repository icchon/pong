export class User {
    constructor (
        public readonly user_id: number | null,
        public readonly identifier: string,// credential?
        public  name: string | null,
        public friend_ids: number[] = [],
    ) {}
}
