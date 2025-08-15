import { Room } from "../../../domain/entities/Room";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";

export class LeaveRoom {
    constructor(
        private roomRepository: IRoomRepository,
    ) {}

    /**
     * 指定されたルームからユーザーを退出させる
     * @param leaveRoomId - 退出するルームのID
     * @param userId - 退出するユーザーのID
     * @returns 退出が成功した場合はtrue、失敗した場合はfalse
     */
    async execute(leaveRoomId: number, userId: number): Promise<boolean> {
        const room: Room | null = await this.roomRepository.findByRoomId(leaveRoomId);
        if (!room) {
            console.log(`Room with ID ${leaveRoomId} not found.`);
            return false;
        }

        // 人数確認はRoomエンティティのremoveParticipantメソッドで行われる
        try {
            room.removeParticipant(userId);
            await this.roomRepository.update(room);
            console.log(`User with ID ${userId} left room with ID ${leaveRoomId}.`);
        } catch (error) {
            console.error(`Error removing user with ID ${userId} from room with ID ${leaveRoomId}:`, error);
            return false;
        }
        return true;
    }
}
