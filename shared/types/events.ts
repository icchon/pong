import type { RoomStatusData, RoomEndData, RoomSettingsUpdateData } from './room';
import type { GameStartData, GameRenderData, GameEndData, GameEventData } from './game';
import type { TournamentStatusData, TournamentMatchStartData, TournamentBracketData } from './tournament';

// WebSocketメッセージの基本構造
export interface WebSocketMessage<T = any> {
    type: string;
    data: T;
}

// クライアントからサーバーへ送信されるメッセージ
export type ClientMessage = 
    | WebSocketMessage<{ roomId: string }> & { type: "room.join" }
    | WebSocketMessage<{ roomId: string }> & { type: "room.status_request" }
    | WebSocketMessage<{}> & { type: "duel.ready" }
    | WebSocketMessage<{}> & { type: "tournament.start" }
    | WebSocketMessage<{}> & { type: "game.ready" }
    | WebSocketMessage<GameEventData> & { type: "game.event" }
    | WebSocketMessage<{}> & { type: "game.surrender" }
    | WebSocketMessage<{}> & { type: "room.again" }
    | WebSocketMessage<{ reason: "navigation" | "page_unload" }> & { type: "room.leave" }
    | WebSocketMessage<RoomSettingsUpdateData> & { type: "room.settings.update" };

// サーバー側でエラーが発生した場合
export interface ErrorData {
    code: string;
    message: string;
}

// トーナメント強制終了データ
export interface TournamentTerminationData {
    tournamentId: number;
    reason: "player_disconnected" | "timeout" | "admin_action";
    disconnectedUserId?: number;
    message: string;
}

// サーバーからクライアントへ送信されるメッセージ
export type ServerMessage = 
    | WebSocketMessage<RoomStatusData> & { type: "room.status" }
    | WebSocketMessage<GameStartData> & { type: "game.start" }
    | WebSocketMessage<GameRenderData> & { type: "game.render" }
    | WebSocketMessage<GameEndData> & { type: "game.end" }
    | WebSocketMessage<RoomEndData> & { type: "room.end" }
    | WebSocketMessage<TournamentStatusData> & { type: "tournament.status" }
    | WebSocketMessage<TournamentBracketData> & { type: "tournament.bracket" }
    | WebSocketMessage<TournamentMatchStartData> & { type: "tournament.match.start" }
    | WebSocketMessage<GameRenderData> & { type: "tournament.match.render" }
    | WebSocketMessage<GameEndData> & { type: "tournament.match.end" }
    | WebSocketMessage<TournamentStatusData> & { type: "tournament.results" }
    | WebSocketMessage<TournamentTerminationData> & { type: "tournament.terminated" }
    | WebSocketMessage<ErrorData> & { type: "error" }
    | WebSocketMessage<{ message: string }> & { type: "welcome" };

// 双方向通信のための統合型
export type WebSocketEvent = ClientMessage | ServerMessage;