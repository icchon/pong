// Tournament player information
export interface TournamentPlayer {
    id: string;
    index?: number;
    name: string;
    eliminated: boolean;
    history?: TournamentPlayerHistory[];
}

// Tournament player match history
export interface TournamentPlayerHistory {
    round: number;
    opponent_id: string;
    opponent_name: string;
    score: number;
    eliminated: boolean;
}

// Current duel participants
export interface TournamentDuel {
    id: string;
    name: string;
}

// "tournament.status" message data
export interface TournamentStatusData {
    players: TournamentPlayer[];
    duel_ongoing: boolean;
    duel: TournamentDuel[];
}

// "tournament.start" message data
export interface TournamentStartData {
    tournament_id: number;
    room_id: number;
    participants: {
        id: string;
        name: string;
    }[];
}