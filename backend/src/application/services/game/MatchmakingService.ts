import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";

export class MatchmakingService {
    private activeRoomMap: Map<Room["room_id"], Room> = new Map();
    private connectionsMap: Map<Room["room_id"], any> = new Map();
    private userRoomMap: Map<User["user_id"], Room["room_id"]> = new Map();

    constructor(private roomRepository: IRoomRepository) {}

    public async joinOrCreateDuelRandomMatch(user: User): Promise<Room | null> {
        console.log(`Attempting to join or create a random duel match for user: ${user.name}`);
        if (this.userRoomMap.has(user.user_id)) {
            console.log(`${user.name} is already connected to a room.`);
            return null; // 既に接続されている場合は何もしない
        }
        for (const room of this.activeRoomMap.values()) {
            if (room.is_random && room.game_type === "duel" && room.status === "waiting"
                && room.participants.length < room.max_participants
            ) {
                try {
                    room.addParticipant(user)
                    this.userRoomMap.set(user.user_id, room.room_id!);
                    return room;
                } catch (error) {
                    console.error("Error adding participant to room:", error);
                }
            }
        }

        let newRoom: Room = new Room(null, true, "duel", 2);

        try {
            newRoom.addParticipant(user);
            this.userRoomMap.set(user.user_id, newRoom.room_id!);
        } catch (error) {
            console.error("Error adding participant to new room:", error);
            throw error; // エラーを再スローして呼び出し元に通知
        }

        // dbに登録されるとroom_idが設定される
        newRoom = await this.roomRepository.create(newRoom);

        this.activeRoomMap.set(newRoom.room_id!, newRoom);
        this.connectionsMap.set(newRoom.room_id!, null);
        // いい感じにwsを接続する
        // どんなな感じでwsを保持する？

        console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);
        return newRoom;
    }
}