import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";

export class GameStartService {
    constructor(
        private roomRepository: IRoomRepository,
        private matchRepository: IMatchRepository
    ) {}

    public async createMatchFromRoom(roomId: number): Promise<Match | null> {
        console.log(`Attempting to create a match from room: ${roomId}`);

        const room: Room | null = await this.roomRepository.findByRoomId(roomId);

        if (!room) {
            console.log(`Room with ID ${roomId} not found.`);
            return null;
        }

        if (room.status !== "waiting") {
            console.log(`Room with ID ${roomId} is not in a waiting state.`);
            return null;
        }

        if (room.participants.length !== room.max_participants) {
            console.log(`Room with ID ${roomId} does not have the required number of participants.`);
            return null;
        }

        const participantIds = room.participants.map((user: User) => user.user_id);

        try {
            const match = await this.matchRepository.create(roomId, participantIds);
            console.log(`Match created successfully from room ${roomId}:`, match);

            room.status = "in_progress"; // ルームのステータスを更新
            await this.roomRepository.update(room);
            // マッチの情報を返す
            return match;
        } catch (error: any) {
            throw new Error(`Error creating match from room ${roomId}: ${error.message}`);
        }
    }
}