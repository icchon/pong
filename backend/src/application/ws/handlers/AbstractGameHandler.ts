import { WebSocket } from "ws";
import { ClientMessage } from "@pong/shared/types/events";
import { PlayerInput } from "../../services/game/GameService";

interface AuthenticatedWebSocket extends WebSocket {
    userId?: number;
    roomId?: number;
    gameContext?: "duel" | "tournament";
}

export abstract class AbstractGameHandler {
    
    public async handleGameMessages(
        socket: AuthenticatedWebSocket,
        message: ClientMessage,
        sendMessage: (socket: WebSocket, message: string) => void
    ): Promise<void> {
        const { userId, roomId } = socket;

        if (!userId || roomId === undefined) {
            console.error("[AbstractGameHandler] Connection details not found for socket.");
            sendMessage(
                socket,
                JSON.stringify({
                    type: "error",
                    data: { code: "AUTH_ERROR", message: "Authentication required" }
                })
            );
            return;
        }

        switch (message.type) {
            case "game.event": {
                await this.handleGameEvent(userId, roomId, message.data, sendMessage, socket);
                break;
            }
            case "game.ready": {
                await this.handleGameReady(userId, roomId, sendMessage, socket);
                break;
            }
            case "game.surrender": {
                await this.handleGameSurrender(userId, roomId, sendMessage, socket);
                break;
            }
            default:
                console.warn(`[AbstractGameHandler] Unknown game message type: ${message.type}`);
                sendMessage(
                    socket,
                    JSON.stringify({
                        type: "error",
                        data: {
                            code: "UNKNOWN_GAME_MESSAGE",
                            message: `Unknown game message type: ${message.type}`,
                        },
                    })
                );
        }
    }

    private async handleGameEvent(
        userId: number,
        roomId: number,
        data: any,
        sendMessage: (socket: WebSocket, message: string) => void,
        socket: WebSocket
    ): Promise<void> {
        console.log(`[${this.getHandlerName()}] *** GAME EVENT RECEIVED *** Player ${userId} sent input: ${data.key_event} ${data.keycode} in room ${roomId}`);
        
        try {
            const playerInput: PlayerInput = {
                playerId: userId,
                keycode: data.keycode,
                type: data.key_event as "keydown" | "keyup",
            };
            console.log(`[${this.getHandlerName()}] *** CALLING handlePlayerInput *** with:`, playerInput);
            await this.handlePlayerInput(roomId, playerInput);
            console.log(`[${this.getHandlerName()}] *** PLAYER INPUT HANDLED SUCCESSFULLY ***`);
        } catch (error) {
            console.error(`[${this.getHandlerName()}] *** ERROR HANDLING PLAYER INPUT ***:`, error);
            sendMessage(
                socket,
                JSON.stringify({
                    type: "error",
                    data: { 
                        code: "GAME_EVENT_ERROR", 
                        message: error instanceof Error ? error.message : "Failed to handle player input" 
                    }
                })
            );
        }
    }

    private async handleGameReady(
        userId: number,
        roomId: number,
        sendMessage: (socket: WebSocket, message: string) => void,
        socket: WebSocket
    ): Promise<void> {
        console.log(`[${this.getHandlerName()}] Player ${userId} is ready for game`);
        
        try {
            await this.setPlayerReady(roomId, userId);
            console.log(`[${this.getHandlerName()}] Player ${userId} marked as ready`);
        } catch (error) {
            console.error(`[${this.getHandlerName()}] Error setting player ready:`, error);
            sendMessage(
                socket,
                JSON.stringify({
                    type: "error",
                    data: { 
                        code: "GAME_READY_ERROR", 
                        message: error instanceof Error ? error.message : "Failed to set player ready" 
                    }
                })
            );
        }
    }

    private async handleGameSurrender(
        userId: number,
        roomId: number,
        sendMessage: (socket: WebSocket, message: string) => void,
        socket: WebSocket
    ): Promise<void> {
        console.log(`[${this.getHandlerName()}] Player ${userId} is surrendering`);
        
        try {
            await this.handlePlayerSurrender(roomId, userId);
            console.log(`[${this.getHandlerName()}] Player ${userId} surrender processed`);
        } catch (error) {
            console.error(`[${this.getHandlerName()}] Error handling surrender:`, error);
            sendMessage(
                socket,
                JSON.stringify({
                    type: "error",
                    data: { 
                        code: "GAME_SURRENDER_ERROR", 
                        message: error instanceof Error ? error.message : "Failed to handle surrender" 
                    }
                })
            );
        }
    }

    // 抽象メソッド - 各実装で具体的な処理を定義
    protected abstract setPlayerReady(roomId: number, userId: number): Promise<void>;
    protected abstract handlePlayerInput(roomId: number, input: PlayerInput): Promise<void>;
    protected abstract handlePlayerSurrender(roomId: number, userId: number): Promise<void>;
    protected abstract getHandlerName(): string;
}