export class UserStats {
    constructor(
        public readonly user_id: number,
        public total_matches: number = 0,
        public total_wins: number = 0,
        public total_losses: number = 0,
        public win_rate: number = 0,
        public current_rating: number = 0,
        public highest_rating: number = 0,
        public last_played: Date | null = null
    ) {}
}