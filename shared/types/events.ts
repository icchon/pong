import type { RoomStatusData, RoomEndData, RoomSettingsUpdateData } from './room';
import type { GameStartData, GameRenderData, GameEndData, GameEventData } from './game';
import type { TournamentStatusData, TournamentStartData } from './tournament';

// WebSocketメッセージの基本構造
export interface WebSocketMessage<T = any> {
    type: string;
    data: T;
}

// クライアントからサーバーへ送信されるメッセージ
export type ClientMessage = 
    | WebSocketMessage<{ roomId: string }> & { type: "room.join" }
    | WebSocketMessage<{ roomId: string }> & { type: "room.status_request" }
    | WebSocketMessage<{}> & { type: "game.ready" }
    | WebSocketMessage<GameEventData> & { type: "game.event" }
    | WebSocketMessage<{}> & { type: "game.surrender" }
    | WebSocketMessage<{}> & { type: "room.again" }
    | WebSocketMessage<{ reason: "navigation" | "page_unload" }> & { type: "room.leave" }
    | WebSocketMessage<RoomSettingsUpdateData> & { type: "room.settings.update" }
    | WebSocketMessage<{ roomId: string }> & { type: "tournament.request_start" };

// サーバー側でエラーが発生した場合
export interface ErrorData {
    code: string;
    message: string;
}

// サーバーからクライアントへ送信されるメッセージ
export type ServerMessage = 
    | WebSocketMessage<RoomStatusData> & { type: "room.status" }
    | WebSocketMessage<GameStartData> & { type: "game.start" }
    | WebSocketMessage<GameRenderData> & { type: "game.render" }
    | WebSocketMessage<GameEndData> & { type: "game.end" }
    | WebSocketMessage<RoomEndData> & { type: "room.end" }
    | WebSocketMessage<ErrorData> & { type: "error" }
    | WebSocketMessage<{ message: string }> & { type: "welcome" }
    | WebSocketMessage<TournamentStartData> & { type: "tournament.start" }
    | WebSocketMessage<TournamentStatusData> & { type: "tournament.status" };

// 双方向通信のための統合型
export type WebSocketEvent = ClientMessage | ServerMessage;