import { register, collectDefaultMetrics, Counter, Histogram, Gauge } from 'prom-client';

// デフォルトメトリクスを収集（CPU、メモリ、Node.js内部メトリクスなど）
collectDefaultMetrics();

// HTTPリクエスト数のカウンター
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

// HTTPリクエスト処理時間のヒストグラム
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

// アクティブなWebSocket接続数のゲージ
export const websocketConnections = new Gauge({
  name: 'websocket_connections_active',
  help: 'Number of active WebSocket connections'
});

// データベース接続数のゲージ
export const databaseConnections = new Gauge({
  name: 'database_connections_active',
  help: 'Number of active database connections'
});

// エラー数のカウンター
export const errorsTotal = new Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type']
});

// ゲーム関連のメトリクス
export const gameSessionsActive = new Gauge({
  name: 'game_sessions_active',
  help: 'Number of active game sessions'
});

export const gameMatchesTotal = new Counter({
  name: 'game_matches_total',
  help: 'Total number of game matches',
  labelNames: ['result']
});

// メトリクスエンドポイント用の関数
export async function getMetrics(): Promise<string> {
  return await register.metrics();
}

// メトリクスレジストリを取得
export { register };
