import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import logger from "../../../infrastructure/logging/logging";

export class LeaveRoom {
	constructor(private roomRepository: IRoomRepository) {}

	/**
	 * 指定されたルームからユーザーを退出させる
	 * @param leaveRoomId - 退出するルームのID
	 * @param userId - 退出するユーザー
	 * @returns 退出が成功した場合はtrue、失敗した場合はfalse
	 */
	async execute(leaveRoomId: number, user: User): Promise<boolean> {
		const room: Room | null = await this.roomRepository.findByRoomId(leaveRoomId);
		if (!room) {
			logger.warn(`Room with ID ${leaveRoomId} not found.`);
			return false;
		}

		// 人数確認はRoomエンティティのremoveParticipantメソッドで行われる
		try {
			room.removeParticipant(user);
			await this.roomRepository.update(room);
		} catch (error) {
			logger.error(
				`Error removing user with ID ${user.user_id} from room with ID ${leaveRoomId}:`,
				error
			);
			return false;
		}
		return true;
	}
}
