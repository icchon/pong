export class MatchHistory {
    constructor(
        public readonly match_id: number, // Room: room_id
        public readonly tournament_id: number | null, // トーナメントのマッチでない場合はnull
        public readonly opponent_display_name: string,
        public readonly opponent_score: number,
        public readonly user_score: number,
        public readonly result: "win" | "lose",
        public readonly played_at: Date,
    ) {}
}