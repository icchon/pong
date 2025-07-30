export class MatchHistory {
    constructor(
        public match_id: number, // Room: room_id
        public tournament_id: number | null, // トーナメントのマッチでない場合はnull
        public opponent_display_name: string,
        public opponent_score: number,
        public user_score: number,
        public result: "win" | "lose",
        public played_at: Date,
    ) {}
}