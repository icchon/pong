import { User } from "../../../domain/entities/User";
import { IUserRepository } from "../../../domain/repositories/IUserRepositories";

/**
 * ユーザー情報を更新する
 * @param userId - 更新するユーザーのID
 * @param userData - 更新するユーザー情報の部分的なデータ
 * @returns 更新されたユーザー情報
 * @throws ユーザーが存在しない場合はnullを返す
 */
export class UpdateUserUseCase {
    constructor(private userRepository: IUserRepository) {}

    async execute(userId: number, userData: Partial<User>): Promise<User | null> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            return null;
        }
        const updatedUser = { ...user, ...userData };
        return this.userRepository.update(updatedUser);
    }
}
