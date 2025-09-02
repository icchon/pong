// レート推移グラフの各データポイント
export interface IRatingDataPoint {
  date: string;
  rating: number;
}

// stats エンドポイントのレスポンス全体
export interface IUserStatsResponse {
  currentRating: number;
  highestRating: number;
  totalWins: number;
  totalLosses: number;
  lastPlayedAt: string;
  ratingHistory: IRatingDataPoint[];
}
