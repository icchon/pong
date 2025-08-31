import { Match } from "../../../domain/entities/Match";
import { GameService, PlayerInput } from "./GameService";
import { ConnectionManager } from "./ConnectionManager";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { GameSetting } from "../../../domain/game/GameSetting";
import { WsService } from "../../ws/wsService";
import { User } from "../../../domain/entities/User";

export class GameManager {
    private activeGames: Map<number, GameService> = new Map();

    constructor(
        private readonly connectionManager: ConnectionManager,
        private readonly userRepository: IUserRepository,
        private readonly wsService: WsService,
    ) {}

    public async startNewGame(match: Match, gameSetting: GameSetting): Promise<void> {
        if (this.activeGames.has(match.room_id)) {
            console.log(`[GameManager] Game for room ${match.room_id} is already active.`);
            return;
        }

        // 試合の参加者情報を取得
        const players : (User | null)[] = await Promise.all(
            match.participant_ids.map(id => this.userRepository.findById(id))
        );

        // nullが含まれていないかチェック（型ガード）
        const validPlayers = players.filter((p): p is User => p !== null);
        if (validPlayers.length !== match.participant_ids.length) {
            console.error("[GameManager] Could not find all players for the match.");
            return;
        }

        console.log(`[GameManager] Starting new game for room ${match.room_id}`);
        const gameService = new GameService(
            match,
            validPlayers,
            gameSetting,
            this.connectionManager,
            this.wsService,
        );

        this.activeGames.set(match.room_id, gameService);
    }

    public endGame(roomId: number): void {
        const game = this.activeGames.get(roomId);
        if (game) {
            game.stopGame();
            this.activeGames.delete(roomId);
            console.log(`[GameManager] Game for room ${roomId} ended and cleaned up.`);
        }
    }

    public handlePlayerInput(roomId: number, input: PlayerInput): void {
        console.log(`[GameManager] Handling player input for room ${roomId}: ${input.playerId}, ${input.type}, ${input.keycode}`);
        const game = this.activeGames.get(roomId);
        if (game) {
            game.handlePlayerInput(input);
        } else {
            console.warn(`[GameManager] No active game found for room ${roomId} to handle input.`);
        }
    }

    public handleDisconnect(roomId: number, userId: number): void {
        console.log(`[GameManager] Handling disconnect for user ${userId} in room ${roomId}.`);
        const game = this.activeGames.get(roomId);
        if (game) {
            game.handleDisconnect(userId);
        } else {
            console.warn(`[GameManager] No active game found for room ${roomId} to handle disconnect.`);
        }
    }
}
