import { User } from "../../../domain/entities/User";
import { IUserRepository } from "../../../domain/repositories/IUserRepositories";
import { FindOrCreateUserDTO } from "./dto/FindOrCreateUserFromOAuth.dto";

/**
 * ユーザーを識別子で検索し、存在しない場合は新規作成する
 * @param dto - ユーザー情報を含むDTO
 * @returns ユーザー情報
 * @throws ユーザーが存在しない場合は新規作成される
 */
export class FindOrCreateUserUseCase {
    constructor(private userRepository: IUserRepository) {}

    async execute(dto: FindOrCreateUserDTO): Promise<User> {
        const existUser = await this.userRepository.findByIdentifier(dto.identifier);
        if (existUser) {
            return existUser;
        }
        const newUser = new User(null, dto.identifier, dto.nickname);
        return this.userRepository.create(newUser);
    }
}
