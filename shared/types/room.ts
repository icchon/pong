
// "room.status" 
export interface RoomStatusData {
    players: {
        id: string;
        name: string;
    }[];
}

// "room.end" 
export interface RoomEndData {
    event: string;
}

// "players.status" 
export interface PlayersStatusData {
    players: {
        id: string;
        name: string;
        ready: boolean;
    }[];
}