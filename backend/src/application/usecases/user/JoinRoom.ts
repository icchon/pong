import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import logger from "../../../infrastructure/logging/logging";

export class JoinRoom {
	constructor(private roomRepository: IRoomRepository) {}

	/**
	 * 指定されたルームにユーザーを参加させる
	 * @param joinRoomId - 参加するルームのID
	 * @param userId - 参加するユーザー
	 * @returns 参加が成功した場合はtrue、失敗した場合はfalse
	 */

	async execute(joinRoomId: number, user: User): Promise<boolean> {
		const room: Room | null = await this.roomRepository.findByRoomId(joinRoomId);
		if (!room) {
			logger.warn(`Room with ID ${joinRoomId} not found.`);
			return false;
		}

		// 人数確認はRoomエンティティのaddParticipantメソッドで行われる
		try {
			room.addParticipant(user);
			await this.roomRepository.update(room);
		} catch (error) {
			logger.error(
				`Error adding user with ID ${user.user_id} to room with ID ${joinRoomId}:`,
				error
			);
			return false;
		}
		return true;
	}
}
