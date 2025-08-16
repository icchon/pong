export class User {
	constructor(
		public readonly user_id: number,
		public readonly name: string,
        public readonly created_at: Date,
        public updated_at: Date,
        public readonly identifier: string
	) {}
}
