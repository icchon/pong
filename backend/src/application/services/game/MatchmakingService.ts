import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { ActiveRoomManager } from "./ActiveRoomManager";
import { ConnectionManager } from "./ConnectionManager";

export class MatchmakingService {
    constructor(
        private roomRepository: IRoomRepository,
        private activeRoomManager: ActiveRoomManager,
        private connectionManager: ConnectionManager
    ) {}

    public async joinOrCreateDuelRandomMatch(user: User): Promise<Room | null> {
        console.log(`Attempting to join or create a random duel match for user: ${user.name}`);
        if (this.connectionManager.find(user.user_id)) {
            console.log(`${user.name} is already connected to a room.`);
            return null; // 既に接続されている場合は何もしない
        }
        const room: Room | null = this.activeRoomManager.findJoinableDuelRandomRoom();

        if (room) {
            console.log(`${user.name} joined existing random duel room: ${room.room_id}`);
            room.addParticipant(user);
            /**
             * 既存の部屋に参加するためのWebSocket接続を確立する
             */
            this.connectionManager.add(user.user_id, null); // null -> ws?
            return room;
        }

        let newRoom: Room = new Room(null, true, "duel", 2);

        newRoom.addParticipant(user);

        newRoom = await this.roomRepository.create(newRoom);
        this.activeRoomManager.add(newRoom);
        /**
         * 新しい部屋に参加するためのWebSocket接続を確立する
         */
        this.connectionManager.add(user.user_id, null); 

        console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);
        return newRoom;
    }
}