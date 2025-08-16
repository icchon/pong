import { plainToInstance } from "class-transformer";

export class User {
	constructor(
		public readonly user_id: number,
		public readonly name: string,
        public readonly created_at: Date,
        public updated_at: Date,
        public readonly identifier: string
	) {}

    static toInstance<T>(user: T): User | null {
        if (!user)
            return null;
        const userInstance: User = plainToInstance(User, user);
        return userInstance;
    }

    static toInstances<T>(users: T[]): User[]{
        if (!users)
            return [];
        const userInstances = users.map((u) => 
            this.toInstance(u)).filter((user): user is User => user !== null);
        return userInstances;
    }
}
