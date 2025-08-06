import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";

export class MatchmakingService {
    private activeRooms: Map<Room["room_id"], Room> = new Map();
    // user_idをキーにして、socketを管理する仮
    private connections: Map<Room["room_id"], Map<User["user_id"], any>> = new Map();

    constructor(private roomRepository: IRoomRepository) {}

    public async joinOrCreateDuelRandomMatch(user: User): Promise<Room> {
        for (const room of this.activeRooms.values()) {
            if (room.is_random && room.game_type === "duel"
                && room.status === "waiting") {
                    try {
                        room.addParticipant(user);
                        return room;
                    } catch (error) {
                        console.error("Error adding participant to room:", error);
                    }
            }
        }

        let newRoom = new Room(
            null,
            true,
            "duel",
            2,
        );

        try {
            newRoom.addParticipant(user);
        } catch (error) {
            console.error("Error adding participant to new room:", error);
            throw error; // エラーを再スローして呼び出し元に通知
        }

        // dbに登録されるとroom_idが設定される
        newRoom = await this.roomRepository.create(newRoom);

        this.activeRooms.set(newRoom.room_id!, newRoom);
        console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);
        // いい感じにwsを接続する
        return newRoom;
    }
}