import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { ConnectionManager } from "./ConnectionManager";
import { JoinRoom } from "../../usecases/user/JoinRoom";

export class MatchmakingService {
    private joinRoom: JoinRoom;

	constructor(
		private roomRepository: IRoomRepository,
		private connectionManager: ConnectionManager
	) {
        this.joinRoom = new JoinRoom(this.roomRepository);
    }

	public async joinOrCreateDuelRandomMatch(user: User): Promise<Room | null> {
		console.log(`Attempting to join or create a random duel match for user: ${user.name}`);

		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return null; // 既に接続されている場合は何もしない
		}
		const room: Room | null = await this.roomRepository.findDuelRandomRoom();

		if (room) {
            this.joinRoom.execute(room.room_id, user.user_id);
			/**
			 * 既存の部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, null); // null -> ws?
			return room;
		}

		try {
			const newRoom = await this.roomRepository.create("duel", 2, true);
            console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);

            this.joinRoom.execute(newRoom.room_id, user.user_id);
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
