// レート推移グラフの各データポイント
interface IRatingDataPoint {
  date: string;
  rating: number;
}

// stats エンドポイントのレスポンス全体
interface IUserStatsResponse {
  currentRating: number;
  highestRating: number;
  totalWins: number;
  totalLosses: number;
  lastPlayedAt: string;
  ratingHistory: IRatingDataPoint[];
}
