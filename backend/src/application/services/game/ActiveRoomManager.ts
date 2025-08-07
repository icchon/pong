import { Room } from "../../../domain/entities/Room";

export class ActiveRoomManager {
    private activeRoomMap: Map<Room["room_id"], Room> = new Map()

    constructor() {}

    public add(room: Room): void {
        this.activeRoomMap.set(room.room_id!, room);
    }

    public remove(roomId: Room["room_id"]): void {
        this.activeRoomMap.delete(roomId);
    }

    public find(roomId: Room["room_id"]): Room | null {
        return this.activeRoomMap.get(roomId) || null;
    }

    public findJoinableDuelRandomRoom(): Room | null {
        for (const room of this.activeRoomMap.values()) {
            if (room.is_random && room.game_type === "duel" && room.status === "waiting"
                && room.participants.length < room.max_participants
            ) {
                return room;
            }
        }
        return null;
    }
}
