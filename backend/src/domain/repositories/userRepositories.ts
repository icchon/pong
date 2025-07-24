import { User } from "../entities/user";

export interface UserRepository {
    create(user: User): Promise<User>;
    update(user: User): Promise<User>;
    findById(userId: number): Promise<User | null>;
}