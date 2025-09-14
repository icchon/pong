import { AbstractGameHandler } from "./AbstractGameHandler";
import { GameManager } from "../../services/game/GameManager";
import { RoomService } from "../../services/game/RoomService";
import { PlayerInput } from "../../services/game/GameService";

export class DuelGameHandler extends AbstractGameHandler {
    constructor(
        private gameManager: GameManager,
        private roomService: RoomService
    ) {
        super();
    }

    protected async setPlayerReady(roomId: number, userId: number): Promise<void> {
        // roomMatchingIdから実際のroom_idを取得
        const room = await this.roomService.findRoomByMatchingId(roomId, "duel");
        if (!room) {
            throw new Error(`Duel room not found for matchingId ${roomId}`);
        }

        // Duelの場合は、room level のready状態を管理（room_participantsテーブル）
        const result = await this.roomService.setPlayerReadyByMatchingId(roomId, userId);
        if (result.isErr()) {
            throw new Error(result.error.message);
        }
    }

    protected async handlePlayerInput(roomId: number, input: PlayerInput): Promise<void> {
        // roomMatchingIdから実際のroom_idを取得
        const room = await this.roomService.findRoomByMatchingId(roomId, "duel");
        if (!room) {
            throw new Error(`Duel room not found for matchingId ${roomId}`);
        }

        this.gameManager.handlePlayerInput(room.room_id, input);
    }

    protected async handlePlayerSurrender(roomId: number, userId: number): Promise<void> {
        // roomMatchingIdから実際のroom_idを取得
        const room = await this.roomService.findRoomByMatchingId(roomId, "duel");
        if (!room) {
            throw new Error(`Duel room not found for matchingId ${roomId}`);
        }

        await this.gameManager.handleSurrender(room.room_id, userId);
    }

    protected getHandlerName(): string {
        return "DuelGameHandler";
    }
}