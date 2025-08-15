import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { ConnectionManager } from "./ConnectionManager";

export class MatchmakingService {
	constructor(
		private roomRepository: IRoomRepository,
		private connectionManager: ConnectionManager
	) {}

	public async joinOrCreateDuelRandomMatch(user: User): Promise<Room | null> {
		console.log(`Attempting to join or create a random duel match for user: ${user.name}`);

		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return null; // 既に接続されている場合は何もしない
		}
		const room: Room | null = await this.roomRepository.findDuelRandomRoom();

		if (room) {
			console.log(`${user.name} joined existing random duel room: ${room.room_id}`);
			room.addParticipant(user.user_id);
            this.roomRepository.update(room);
			/**
			 * 既存の部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, null); // null -> ws?
			return room;
		}

		try {
			const newRoom = await this.roomRepository.create("duel", 2, true);
			newRoom.addParticipant(user.user_id);
			this.roomRepository.update(newRoom);

            console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);

            /**
             * 新しい部屋に参加するためのWebSocket接続を確立する
             */
            this.connectionManager.add(user.user_id, null); // null -> ws?

            return newRoom;
        } catch (error) {
            console.error("Error creating new room:", error);
        }
        return null;
	}
}
