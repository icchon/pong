// トーナメントのプレイヤー情報
export interface TournamentPlayer {
    id: string;
    name: string;
    ready: boolean;
}

// トーナメントのマッチ情報
export interface TournamentMatchInfo {
    match_id: string;
    round_number: number;
    match_order_in_round: number;
    player1: TournamentPlayer | null;
    player2: TournamentPlayer | null;
    winner_id: string | null;
    status: 'waiting' | 'in_progress' | 'finished';
    is_bye: boolean;
}

// "tournament.status" - トーナメントの現在状態
export interface TournamentStatusData {
    tournament_id: string;
    status: 'waiting' | 'in_progress' | 'finished';
    total_participants: number;
    current_participants: number;
    max_participants: number;
    current_round: number;
    total_rounds: number;
    current_match: TournamentMatchInfo | null;
    next_matches: TournamentMatchInfo[];
    winner: TournamentPlayer | null;
}

// "tournament.bracket" - トーナメント表の情報
export interface TournamentBracketData {
    tournament_id: string;
    rounds: {
        round_number: number;
        matches: TournamentMatchInfo[];
    }[];
}

// "tournament.match.start" - トーナメント内のマッチ開始
export interface TournamentMatchStartData {
    tournament_id: string;
    match_id: string;
    player1_id: string;
    player2_id: string;
    round_number: number;
}