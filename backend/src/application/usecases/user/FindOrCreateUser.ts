import { User } from "../../../domain/entities/User";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { FindOrCreateUserDTO } from "./dto/FindOrCreateUserFromOAuth.dto";

/**
 * ユーザーを識別子で検索し、存在しない場合は新規作成する
 * @param dto - ユーザー情報を含むDTO
 * @returns ユーザー情報
 * @throws ユーザーが存在しない場合は新規作成される
 */
export class FindOrCreateUser {
	constructor(private userRepository: IUserRepository) {}

	async execute(dto: FindOrCreateUserDTO): Promise<User> {
		const existUser: User | null = await this.userRepository.findByIdentifier(dto.identifier);
		if (existUser) {
			console.log("User already exists:", existUser);
			return existUser;
		}

        const newUser: User = await this.userRepository.create(dto.nickname as string, dto.identifier);
        return newUser;

		// const newUser = new User(null, dto.identifier, dto.nickname);
		// console.log("Creating new user:", newUser);
		// return new this.userRepository.create(newUser);
	}
}
