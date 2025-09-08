//ゲームロジックの本実装のタイミングで削除
export interface MatchStateDTO {
    ball: {
        x: number;
        y: number;
    };
    player1: {
        user_id: number;
        display_name: string;
        x: number;
        y: number;
        score: number;
    };
    player2: {
        user_id: number;
        display_name: string;
        x: number;
        y: number;
        score: number;
    };
}

// Export room types
export * from './room';
export * from './events';
