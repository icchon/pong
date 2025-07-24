import { User } from "../../../domain/entities/User";
import { IUserRepository } from "../../../domain/repositories/IUserRepositories";

/**
 * ユーザーをIDで検索する
 * @param userId - 検索するユーザーのID
 * @returns ユーザー情報
 * @throws ユーザーが存在しない場合はnullを返す
 */
export class GetUserUseCase {
    constructor(private userRepository: IUserRepository) {}

    async execute(userId: number): Promise<User | null> {
        return this.userRepository.findById(userId);
    }
}
