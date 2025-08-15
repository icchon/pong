import { Room } from "../../../domain/entities/Room";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";

export class JoinRoom {
    constructor(
        private roomRepository: IRoomRepository,
    ) {}

    /**
     * 指定されたルームにユーザーを参加させる
     * @param joinRoomId - 参加するルームのID
     * @param userId - 参加するユーザーのID
     * @returns 参加が成功した場合はtrue、失敗した場合はfalse
     */

    async execute(joinRoomId: number, userId: number): Promise<boolean> {
        const room: Room | null = await this.roomRepository.findByRoomId(joinRoomId);
        if (!room) {
            console.log(`Room with ID ${joinRoomId} not found.`);
            return false;
        }

        // 人数確認はRoomエンティティのaddParticipantメソッドで行われる
        try {
            room.addParticipant(userId);
            await this.roomRepository.update(room);
            console.log(`User with ID ${userId} joined room with ID ${joinRoomId}.`);
        } catch (error) {
            console.error(`Error adding user with ID ${userId} to room with ID ${joinRoomId}:`, error);
            return false;
        }
        return true;
    }
}
