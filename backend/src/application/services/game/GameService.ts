import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { GameSetting } from "../../../domain/game/GameSetting";
import { GameRenderData, Ball, GameEndData, GameStartData } from "@pong/shared/types/game";
import { ServerMessage } from "@pong/shared/types/events";
import { ConnectionManager } from "./ConnectionManager";
import { WsService } from "../../ws/wsService";

// プレイヤーからの入力を表現するインターフェース
export interface PlayerInput {
    playerId: number;
    keycode: number;
    type: "keyup" | "keydown";
}

export class GameService {
    public match: Match;
    private players: User[];
    private gameSetting: GameSetting;
    private ball: Ball;
    private gameLoop: NodeJS.Timeout | null = null;

    // ゲームの状態
    private player1Paddle: { x: number; y: number };
    private player2Paddle: { x: number; y: number };
    private player1Score: number;
    private player2Score: number;

    // プレイヤーの入力状態
    private player1MoveDirection: "left" | "right" | "none" = "none";
    private player2MoveDirection: "left" | "right" | "none" = "none";

    // ゲームの定数
    private static readonly GAME_WIDTH = 600;
    private static readonly GAME_HEIGHT = 800;
    private static readonly PADDLE_HEIGHT = 15;
    private static readonly PADDLE_WIDTH = 100;
    private static readonly BALL_SIZE = 15;
    private static readonly WINNING_SCORE = 10;
    private static readonly PADDLE_SPEED = 10;

    constructor(
        match: Match,
        players: User[],
        gameSetting: GameSetting,
        private connManager: ConnectionManager, // WebSocketコネクションを管理
        private wsService: WsService           // WebSocketメッセージを送信
    ) {
        this.match = match;
        this.players = players;
        this.gameSetting = gameSetting;
        this.ball = this.initializeBall();

        // パドルやスコアの初期化
        this.player1Paddle = {
            x: GameService.GAME_WIDTH / 2 - GameService.PADDLE_WIDTH / 2,
            y: GameService.PADDLE_HEIGHT,
        };
        this.player2Paddle = {
            x: GameService.GAME_WIDTH / 2 - GameService.PADDLE_WIDTH / 2,
            y: GameService.GAME_HEIGHT - GameService.PADDLE_HEIGHT * 2,
        };
        this.player1Score = 0;
        this.player2Score = 0;

        // ゲームを開始
        this.match.start();
        this.startGameLoop();
    }

    private startGameLoop(): void {
        if (this.gameLoop) return;

        this.notifyGameStart(); // ゲーム開始を通知

        this.gameLoop = setInterval(() => {
            if (this.match.status === "in_progress") {
                this.updateState(1000 / 60);
                this.notifyGameRender(); // ゲーム状態を通知
            } else {
                this.stopGame();
            }
        }, 1000 / 60);
    }

    public stopGame(): void {
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
            this.gameLoop = null;
        }
    }

    public handleDisconnect(disconnectingUserId: number): void {
        if (this.match.status !== "in_progress") return;
        const remainingPlayer = this.players.find((p) => p.user_id !== disconnectingUserId);
        if (remainingPlayer) {
            this.match.finish(remainingPlayer);
            this.notifyEndGame();
        }
        this.stopGame();
    }

    public handlePlayerInput(input: PlayerInput): void {
        console.log(`[GameService] Player input received: ${input.playerId}, ${input.type}, ${input.keycode}`);
        const playerIndex = this.players.findIndex((p) => p.user_id === input.playerId);
        if (playerIndex === -1) return;

        let move: "left" | "right" | "none" = "none";
        if (input.type === "keydown") {
            if (input.keycode === 37) move = "left";
            if (input.keycode === 39) move = "right";
        }

        if (playerIndex === 0) {
            this.player1MoveDirection = move;
        } else {
            this.player2MoveDirection = move;
        }
    }

    private initializeBall(): Ball {
        console.log("[GameService] Initializing ball.");
        return {
            pos: {
                x: GameService.GAME_WIDTH / 2 - GameService.BALL_SIZE / 2,
                y: GameService.GAME_HEIGHT / 2 - GameService.BALL_SIZE / 2,
            },
            direction: {
                x: this.gameSetting.ball_speed,
                y: this.gameSetting.ball_speed,
            },
        };
    }

    private resetBall(): void {
        console.log("[GameService] Resetting ball.");
        this.ball.pos.x = GameService.GAME_WIDTH / 2 - GameService.BALL_SIZE / 2;
        this.ball.pos.y = GameService.GAME_HEIGHT / 2 - GameService.BALL_SIZE / 2;
        this.ball.direction.y *= -1;
        this.ball.direction.x = (Math.random() > 0.5 ? 1 : -1) * this.gameSetting.ball_speed;
    }

    public updateState(deltaTime: number): void {
        // console.log("[GameService] Updating game state.");
        const dt = deltaTime / (1000 / 60);
        if (this.player1MoveDirection === "left") {
            this.player1Paddle.x = Math.max(0, this.player1Paddle.x - GameService.PADDLE_SPEED * dt);
        } else if (this.player1MoveDirection === "right") {
            this.player1Paddle.x = Math.min(
                GameService.GAME_WIDTH - GameService.PADDLE_WIDTH,
                this.player1Paddle.x + GameService.PADDLE_SPEED * dt
            );
        }

        if (this.player2MoveDirection === "left") {
            this.player2Paddle.x = Math.max(0, this.player2Paddle.x - GameService.PADDLE_SPEED * dt);
        } else if (this.player2MoveDirection === "right") {
            this.player2Paddle.x = Math.min(
                GameService.GAME_WIDTH - GameService.PADDLE_WIDTH,
                this.player2Paddle.x + GameService.PADDLE_SPEED * dt
            );
        }

        this.ball.pos.x += this.ball.direction.x * dt;
        this.ball.pos.y += this.ball.direction.y * dt;

        if (this.ball.pos.x <= 0 || this.ball.pos.x >= GameService.GAME_WIDTH - GameService.BALL_SIZE) {
            this.ball.direction.x *= -1;
        }

        const ball = this.ball;
        const p1Paddle = this.player1Paddle;
        const p2Paddle = this.player2Paddle;

        if (
            ball.direction.y < 0 &&
            ball.pos.y <= p1Paddle.y + GameService.PADDLE_HEIGHT &&
            ball.pos.x + GameService.BALL_SIZE > p1Paddle.x &&
            ball.pos.x < p1Paddle.x + GameService.PADDLE_WIDTH
        ) {
            this.ball.direction.y *= -1;
        }

        if (
            ball.direction.y > 0 &&
            ball.pos.y + GameService.BALL_SIZE >= p2Paddle.y &&
            ball.pos.x + GameService.BALL_SIZE > p2Paddle.x &&
            ball.pos.x < p2Paddle.x + GameService.PADDLE_WIDTH
        ) {
            this.ball.direction.y *= -1;
        }

        if (this.ball.pos.y >= GameService.GAME_HEIGHT - GameService.BALL_SIZE) {
            this.player1Score++;
            console.log(`[GameService] Player 1 scored! Score: ${this.player1Score}-${this.player2Score}`);
            this.checkForWinner();
            if (this.match.status !== "finished") {
                this.resetBall();
            }
        } else if (this.ball.pos.y <= 0) {
            this.player2Score++;
            console.log(`[GameService] Player 2 scored! Score: ${this.player1Score}-${this.player2Score}`);
            this.checkForWinner();
            if (this.match.status !== "finished") {
                this.resetBall();
            }
        }
    }

    private checkForWinner(): void {
        if (this.player1Score >= GameService.WINNING_SCORE) {
            console.log(`[GameService] Player 1 wins! Final Score: ${this.player1Score}-${this.player2Score}`);
            this.match.finish(this.players[0]);
            this.notifyEndGame();
        } else if (this.player2Score >= GameService.WINNING_SCORE) {
            console.log(`[GameService] Player 2 wins! Final Score: ${this.player1Score}-${this.player2Score}`);
            this.match.finish(this.players[1]);
            this.notifyEndGame();
        }
    }

    private notifyGameStart(): void {
        console.log("[GameService] Notifying game start.");
        const message: ServerMessage = {
            type: "game.start",
            data: { ball: this.ball } as GameStartData,
        };
        this.broadcast(message);
    }

    private notifyGameRender(): void {
        // console.log("[GameService] Notifying game render.");
        const message: ServerMessage = {
            type: "game.render",
            data: this.getGameState(),
        };
        this.broadcast(message);
    }

    private notifyEndGame(): void {
        console.log("[GameService] Notifying game end.");
        const gameEndData: GameEndData = {
            players: [
                { id: this.players[0].user_id.toString(), name: this.players[0].name, score: this.player1Score, is_winner: this.match.winner_id === this.players[0].user_id },
                { id: this.players[1].user_id.toString(), name: this.players[1].name, score: this.player2Score, is_winner: this.match.winner_id === this.players[1].user_id },
            ],
        };
        const message: ServerMessage = {
            type: "game.end",
            data: gameEndData,
        };
        this.broadcast(message);
    }

    /**
     * この試合に参加している全プレイヤーにメッセージを送信します。
     */
    private broadcast(message: ServerMessage): void {
        // console.log(`[GameService] Broadcasting message: ${message.type}`);
        const messageString = JSON.stringify(message);
        for (const player of this.players) {
            const socket = this.connManager.findByUserId(player.user_id);
            if (socket) {
                this.wsService.sendMessage(socket, messageString);
            } else {
                console.warn(`[GameService] No socket found for player ${player.user_id}. Cannot send message.`);
            }
        }
    }

    public getGameState(): GameRenderData {
        return {
            ball: this.ball,
            players: [
                {
                    id: this.players[0].user_id.toString(),
                    name: this.players[0].name,
                    x: this.player1Paddle.x,
                    y: this.player1Paddle.y,
                    score: this.player1Score,
                },
                {
                    id: this.players[1].user_id.toString(),
                    name: this.players[1].name,
                    x: this.player2Paddle.x,
                    y: this.player2Paddle.y,
                    score: this.player2Score,
                },
            ],
        };
    }
}
