
// "room.status" 
export interface RoomStatusData {
    players: {
        id: string;
        name: string;
        ready: boolean;
    }[];
    ownerId: string;
}

// "room.end" 
export interface RoomEndData {
    event: string;
}

