// 対戦相手の情報
export interface IMatchHistoryUser {
  userId: string;
  displayName: string;
  rating: number;
}

// 各対戦履歴のデータ
export interface IMatch {
  matchId: string;
  me: IMatchHistoryUser;
  opponent: IMatchHistoryUser;
  result: 'win' | 'lose'; // 勝敗が決まっている場合はリテラル型が便利
  score: string;
  playedAt: string;       // ISO 8601 形式の日付文字列
}

// ページネーション情報
export interface IPagination {
  currentPage: number;
  totalPages: number;
  totalMatches: number;
  hasNextPage: boolean;
}

// /matches エンドポイントのレスポンス全体
export interface IMatchHistoryResponse {
  matches: IMatch[];
  pagination: IPagination;
}