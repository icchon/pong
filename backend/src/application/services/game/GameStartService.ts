import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";
import { IUnitOfWork } from "../../IUnitOfWork";

export class GameStartService {
    constructor(
        private readonly uow: IUnitOfWork,
        private readonly roomRepository: IRoomRepository,
        private readonly matchRepository: IMatchRepository
    ) {}

    public async createMatchFromRoom(roomId: number): Promise<Match | null> {
        console.log(`Attempting to create a match from room: ${roomId}`);

        const room: Room | null = await this.roomRepository.findByRoomId(roomId);

        if (!room) {
            console.error(`Room with ID ${roomId} not found.`);
            return null;
        }

        if (room.status !== "waiting") {
            console.error(`Room with ID ${roomId} is already started or finished.`);
            return null;
        }

        if (room.participants.length !== room.max_participants) {
            console.error(`Room with ID ${roomId} does not have the required number of participants.`);
            return null;
        }

        this.uow.begin();
        try {
            const participantIds = room.participants.map((user: User) => user.user_id);

            const match = await this.matchRepository.create(roomId, participantIds);
            console.error(`Match created successfully from room ${roomId}:`, match);

            room.gameStart();
            await this.roomRepository.update(room);

            this.uow.commit();

            return match;
        } catch (error: any) {
            this.uow.rollback();
            throw new Error(`Error creating match from room ${roomId}: ${error.message}`);
        }
    }
}