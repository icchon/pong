import { WebSocket } from "ws";
import { ClientMessage } from "@pong/shared/types/events";
import { TournamentGameManager } from "../../services/game/TournamentGameManager";
import { PlayerInput } from "../../services/game/GameService";
import { TournamentGameHandler } from "./TournamentGameHandler";

interface AuthenticatedWebSocket extends WebSocket {
    userId?: number;
    roomId?: number;
}

interface MessageHandler {
    handle(
        socket: WebSocket,
        data: any,
        sendMessage: (socket: WebSocket, message: string) => void
    ): Promise<void>;
}

export class TournamentHandler implements MessageHandler {
    private tournamentGameHandler: TournamentGameHandler;

    constructor(private tournamentGameManager: TournamentGameManager) {
        this.tournamentGameHandler = new TournamentGameHandler(tournamentGameManager);
    }

    public async handle(
        socket: AuthenticatedWebSocket,
        message: ClientMessage,
        sendMessage: (socket: WebSocket, message: string) => void
    ): Promise<void> {
        const { userId, roomId } = socket;

        if (!userId || roomId === undefined) {
            console.error("[TournamentHandler] Connection details not found for socket.");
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
            case "tournament.start": {
                console.log(`[TournamentHandler] Processing tournament.start for user ${userId} in room ${roomId}`);
                await this.tournamentGameManager.handleTournamentStart(roomId, userId);
                break;
            }


            case "game.event":
            case "game.ready":
            case "game.surrender": {
                // game.*メッセージは抽象GameHandlerで処理
                await this.tournamentGameHandler.handleGameMessages(socket, message, sendMessage);
                break;
            }

            default:
                console.warn(`[TournamentHandler] Unknown tournament message type: ${message.type}`);
                sendMessage(
                    socket,
                    JSON.stringify({
                        type: "error",
                        data: {
                            code: "UNKNOWN_TOURNAMENT_MESSAGE",
                            message: `Unknown tournament message type: ${message.type}`
                        }
                    })
                );
        }
    }
}