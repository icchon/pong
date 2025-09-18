
// ボールの情報
export interface Ball {
    pos: {
        x: number;
        y: number;
    };
    direction: {
        x: number;
        y: number;
    };
}

// "game.start"
export interface GameStartData {
    ball: Ball;
    delay: number;
}

// "game.event" 
export interface GameEventData {
    key_event: string;
    keycode: number;
}

// "game.render" 
export interface GameRenderData {
    ball: Ball;
    players: {
        id: string;
        name: string;
        x: number;
        y: number;
        score: number;
    }[];
}

// "game.end" 
export interface GameEndData {
    players: {
        id: string;
        name: string;
        score: number;
        is_winner: boolean;
    }[];
    reason?: "score" | "surrender" | "disconnect";
}
