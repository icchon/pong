import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { GameSetting } from "../../../domain/game/GameSetting";
import { GameRenderData, Ball, GameEndData, GameStartData } from "@pong/shared/types/game";
import { ServerMessage } from "@pong/shared/types/events";
import { StatsService } from "../../../domain/services/StatsService";
import { IMatchRepository } from "../../../domain/repositories/IMatchRepository";

import { WsService } from "../../ws/WsService";
import logger from "../../../infrastructure/logging/logging";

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
	private gameLoop: ReturnType<typeof setTimeout> | null = null;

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
		private wsService: WsService, // WebSocketメッセージを送信
		private onGameEnd: () => void,
		private statsService?: StatsService,
		private matchRepository?: IMatchRepository
	) {
		this.match = match;
		this.players = players;
		this.gameSetting = gameSetting;
		console.log(
			`[GameService] CONSTRUCTOR: Ball speed setting = ${this.gameSetting.ball_speed}`
		);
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

		this.gameLoop = setInterval(async () => {
			if (this.match.status === "in_progress") {
				await this.updateState(1000 / 60);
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

	public async handleDisconnect(disconnectingUserId: number): Promise<void> {
		console.log(
			`[GameService] handleDisconnect: disconnectingUserId=${disconnectingUserId}, match.status=${this.match.status}`
		);
		if (this.match.status !== "in_progress") return;
		const remainingPlayer = this.players.find((p) => p.user_id !== disconnectingUserId);
		console.log(`[GameService] handleDisconnect: remainingPlayer=${remainingPlayer?.user_id}`);
		if (remainingPlayer) {
			await this.finishGame(remainingPlayer, "disconnect");
		}
		this.stopGame();
	}

	public handlePlayerInput(input: PlayerInput): void {
		console.log(
			`[GameService] Player input received: ${input.playerId}, ${input.type}, ${input.keycode}`
		);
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

	public async handleSurrender(surrenderingUserId: number): Promise<void> {
		console.log(
			`[GameService] handleSurrender: surrenderingUserId=${surrenderingUserId}, match.status=${this.match.status}`
		);
		if (this.match.status !== "in_progress") return;

		const winner = this.players.find((p) => p.user_id !== surrenderingUserId);
		console.log(`[GameService] handleSurrender: winner=${winner?.user_id}`);
		if (winner) {
			await this.finishGame(winner, "surrender");
		}
		this.stopGame();
	}

	private getRandomDirection(): { x: number; y: number } {
		// 角度の範囲を定義：4つの角度範囲
		const ranges = [
			{ min: 45, max: 70 }, // 右上方向
			{ min: 110, max: 135 }, // 左上方向
			{ min: 215, max: 240 }, // 左下方向
			{ min: 290, max: 315 }, // 右下方向
		];

		// ランダムに範囲を選択
		const selectedRange = ranges[Math.floor(Math.random() * ranges.length)];

		// 選択された範囲内でランダムな角度を生成
		const angle = selectedRange.min + Math.random() * (selectedRange.max - selectedRange.min);
		const radians = (angle * Math.PI) / 180;

		// 角度から方向ベクトルを計算
		const x = Math.cos(radians) * this.gameSetting.ball_speed;
		const y = Math.sin(radians) * this.gameSetting.ball_speed;

		console.log(
			`[GameService] Generated random direction: angle=${angle.toFixed(1)}°, direction=(${x.toFixed(1)}, ${y.toFixed(1)})`
		);

		return { x, y };
	}

	private initializeBall(): Ball {
		console.log(`[GameService] Initializing ball with speed: ${this.gameSetting.ball_speed}`);
		const direction = this.getRandomDirection();

		return {
			pos: {
				x: GameService.GAME_WIDTH / 2 - GameService.BALL_SIZE / 2,
				y: GameService.GAME_HEIGHT / 2 - GameService.BALL_SIZE / 2,
			},
			direction: {
				x: direction.x,
				y: direction.y,
			},
		};
	}

	private resetBall(): void {
		console.log(`[GameService] Resetting ball with speed: ${this.gameSetting.ball_speed}`);
		this.ball.pos.x = GameService.GAME_WIDTH / 2 - GameService.BALL_SIZE / 2;
		this.ball.pos.y = GameService.GAME_HEIGHT / 2 - GameService.BALL_SIZE / 2;

		// 新しいランダム方向を生成
		const direction = this.getRandomDirection();
		this.ball.direction.x = direction.x;
		this.ball.direction.y = direction.y;

		console.log(
			`[GameService] Ball reset: direction=(${this.ball.direction.x.toFixed(1)}, ${this.ball.direction.y.toFixed(1)})`
		);
	}

	public async updateState(deltaTime: number): Promise<void> {
		const dt = deltaTime / (1000 / 60);

		// デバッグ: 現在のボール位置とパドル位置を毎秒1回ログ出力
		if (Math.random() < 0.016) {
			// 約60FPSで1/60 = 1秒に1回
			console.log(
				`[GameService] Ball: pos(${this.ball.pos.x.toFixed(1)}, ${this.ball.pos.y.toFixed(1)}) dir(${this.ball.direction.x.toFixed(1)}, ${this.ball.direction.y.toFixed(1)})`
			);
			console.log(
				`[GameService] Player1 paddle: pos(${this.player1Paddle.x.toFixed(1)}, ${this.player1Paddle.y})`
			);
			console.log(
				`[GameService] Player2 paddle: pos(${this.player2Paddle.x.toFixed(1)}, ${this.player2Paddle.y})`
			);
		}
		if (this.player1MoveDirection === "left") {
			this.player1Paddle.x = Math.max(
				0,
				this.player1Paddle.x - GameService.PADDLE_SPEED * dt
			);
		} else if (this.player1MoveDirection === "right") {
			this.player1Paddle.x = Math.min(
				GameService.GAME_WIDTH - GameService.PADDLE_WIDTH,
				this.player1Paddle.x + GameService.PADDLE_SPEED * dt
			);
		}

		if (this.player2MoveDirection === "left") {
			this.player2Paddle.x = Math.max(
				0,
				this.player2Paddle.x - GameService.PADDLE_SPEED * dt
			);
		} else if (this.player2MoveDirection === "right") {
			this.player2Paddle.x = Math.min(
				GameService.GAME_WIDTH - GameService.PADDLE_WIDTH,
				this.player2Paddle.x + GameService.PADDLE_SPEED * dt
			);
		}

		this.ball.pos.x += this.ball.direction.x * dt;
		this.ball.pos.y += this.ball.direction.y * dt;

		if (
			this.ball.pos.x <= 0 ||
			this.ball.pos.x >= GameService.GAME_WIDTH - GameService.BALL_SIZE
		) {
			this.ball.direction.x *= -1;
		}

		const ball = this.ball;
		const p1Paddle = this.player1Paddle;
		const p2Paddle = this.player2Paddle;

		// Player1パドル（上側）との衝突判定詳細チェック
		// ボールが上向き（負の値）に移動して上側パドルに当たる場合
		const p1YCheck =
			ball.direction.y < 0 &&
			ball.pos.y <= p1Paddle.y + GameService.PADDLE_HEIGHT &&
			ball.pos.y + GameService.BALL_SIZE >= p1Paddle.y;
		const p1XCheck =
			ball.pos.x + GameService.BALL_SIZE > p1Paddle.x &&
			ball.pos.x < p1Paddle.x + GameService.PADDLE_WIDTH;

		// 上側パドルの近くにボールが来たときの詳細ログ
		if (ball.pos.y <= p1Paddle.y + 50 && ball.direction.y < 0) {
			console.log(
				`[GameService] Ball approaching top paddle: ball.y=${ball.pos.y.toFixed(1)}, paddle.y=${p1Paddle.y}, ball.dir.y=${ball.direction.y.toFixed(1)}`
			);
			console.log(
				`[GameService] Y collision check: ${p1YCheck}, X collision check: ${p1XCheck}`
			);
		}

		if (p1YCheck && p1XCheck) {
			console.log(
				`[GameService] Ball hit player1 paddle (top): ball.y=${ball.pos.y}, paddle.y=${p1Paddle.y}, ball.direction.y was ${this.ball.direction.y}`
			);
			this.ball.direction.y = this.gameSetting.ball_speed; // 下向きに跳ね返す（設定速度で正の値）
			this.ball.pos.y = p1Paddle.y + GameService.PADDLE_HEIGHT + 1; // パドルの下に配置
			console.log(
				`[GameService] Ball bounced down with speed ${this.gameSetting.ball_speed}: direction.y=${this.ball.direction.y}, new position.y=${this.ball.pos.y}`
			);
		}

		// Player2パドル（下側）との衝突判定詳細チェック
		const p2YCheck =
			ball.direction.y > 0 &&
			ball.pos.y + GameService.BALL_SIZE >= p2Paddle.y &&
			ball.pos.y <= p2Paddle.y + GameService.PADDLE_HEIGHT;
		const p2XCheck =
			ball.pos.x + GameService.BALL_SIZE > p2Paddle.x &&
			ball.pos.x < p2Paddle.x + GameService.PADDLE_WIDTH;

		// 下側パドルの近くにボールが来たときの詳細ログ
		if (ball.pos.y >= p2Paddle.y - 50 && ball.direction.y > 0) {
			console.log(
				`[GameService] Ball approaching bottom paddle: ball.y=${ball.pos.y.toFixed(1)}, paddle.y=${p2Paddle.y}, ball.dir.y=${ball.direction.y.toFixed(1)}`
			);
			console.log(
				`[GameService] Y collision check: ${p2YCheck}, X collision check: ${p2XCheck}`
			);
		}

		if (p2YCheck && p2XCheck) {
			console.log(
				`[GameService] Ball hit player2 paddle (bottom): ball.y=${ball.pos.y}, paddle.y=${p2Paddle.y}, ball.direction.y was ${this.ball.direction.y}`
			);
			this.ball.direction.y = -this.gameSetting.ball_speed; // 上向きに跳ね返す（設定速度で負の値）
			this.ball.pos.y = p2Paddle.y - GameService.BALL_SIZE - 1; // パドルの上に配置
			console.log(
				`[GameService] Ball bounced up with speed ${this.gameSetting.ball_speed}: direction.y=${this.ball.direction.y}, new position.y=${this.ball.pos.y}`
			);
		}

		// スコアリング判定を衝突判定の後に行う
		// Player1が得点（ボールが下の境界を超えた）
		if (this.ball.pos.y >= GameService.GAME_HEIGHT - GameService.BALL_SIZE) {
			this.player1Score++;
			console.log(
				`[GameService] Player 1 scored! Score: ${this.player1Score}-${this.player2Score}`
			);
			await this.checkForWinner();
			if (this.match.status !== "finished") {
				this.resetBall();
			}
			return; // スコア後は以降の処理をスキップ
		}

		// Player2が得点（ボールが上の境界を超えた）
		if (this.ball.pos.y <= 0) {
			this.player2Score++;
			console.log(
				`[GameService] Player 2 scored! Score: ${this.player1Score}-${this.player2Score}`
			);
			await this.checkForWinner();
			if (this.match.status !== "finished") {
				this.resetBall();
			}
			return; // スコア後は以降の処理をスキップ
		}
	}

	private async checkForWinner(): Promise<void> {
		if (this.player1Score >= GameService.WINNING_SCORE) {
			console.log(
				`[GameService] Player 1 wins! Final Score: ${this.player1Score}-${this.player2Score}`
			);
			await this.finishGame(this.players[0], "score");
		} else if (this.player2Score >= GameService.WINNING_SCORE) {
			console.log(
				`[GameService] Player 2 wins! Final Score: ${this.player1Score}-${this.player2Score}`
			);
			await this.finishGame(this.players[1], "score");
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
		const gameState = this.getGameState();
		if (gameState) {
			const message: ServerMessage = {
				type: "game.render",
				data: gameState,
			};
			this.broadcast(message);
		}
	}

	private notifyEndGame(reason: "disconnect" | "surrender" | "score" = "score"): void {
		console.log(`[GameService] Notifying game end. Reason: ${reason}`);
		const gameEndData: GameEndData = {
			players: [
				{
					id: this.players[0].user_id.toString(),
					name: this.players[0].name,
					score: this.player1Score,
					is_winner: this.match.winner_id === this.players[0].user_id,
				},
				{
					id: this.players[1].user_id.toString(),
					name: this.players[1].name,
					score: this.player2Score,
					is_winner: this.match.winner_id === this.players[1].user_id,
				},
			],
			reason: reason,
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
			const sent = this.wsService.sendMessageToUser(player.user_id, messageString);
			if (!sent) {
				console.warn(
					`[GameService] No socket found for player ${player.user_id}. Cannot send message.`
				);
			}
		}
	}

	public getGameState(): GameRenderData | null {
		// ゲームが終了している場合はnullを返す
		if (this.match.status === "finished") {
			console.log("[GameService] Game is finished, returning null game state");
			return null;
		}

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

	private async finishGame(
		winner: User,
		reason: "score" | "surrender" | "disconnect"
	): Promise<void> {
		console.log(`[GameService] Game finishing - Winner: ${winner.name}, Reason: ${reason}`);

		// スコアをMatchに反映
		this.match.updateScore(this.player1Score, this.player2Score);
		console.log(
			`[GameService] Updating match score before finish: ${this.match.player1_score}-${this.match.player2_score}`
		);

		// マッチを終了状態にする
		this.match.finish(winner);

		// Matchをデータベースに保存
		if (this.matchRepository) {
			try {
				console.log(
					`[GameService] Attempting to update match - ID: ${this.match.match_id}, Winner: ${this.match.winner_id}, Status: ${this.match.status}`
				);

				// match_id が 0 の場合は新規作成として扱う
				if (this.match.match_id === 0) {
					console.log(
						`[GameService] Match ID is 0, creating new match instead of updating`
					);
					// 現状では update のみ実装されているため、ログを出力してスキップ
					console.warn(
						`[GameService] ⚠️ Cannot save match with ID 0 - need proper match creation flow`
					);
				} else {
					await this.matchRepository.update(this.match);
					console.log(
						`[GameService] ✅ Match ${this.match.match_id} updated in database`
					);
				}
			} catch (error) {
				logger.error(`[GameService] ❌ Failed to update match in database:`, error);
			}
		} else {
			console.warn(
				`[GameService] ⚠️ MatchRepository not available, match not saved to database`
			);
		}

		// 統計情報を更新
		await this.recordGameResult();

		// 終了通知
		this.notifyEndGame(reason);

		// ゲーム終了コールバック
		this.onGameEnd();
	}

	private async recordGameResult(): Promise<void> {
		console.log(
			`[GameService] recordGameResult called - statsService: ${!!this.statsService}, winner_id: ${this.match.winner_id}`
		);

		if (!this.statsService) {
			logger.error("[GameService] StatsService not available!");
			return;
		}

		if (!this.match.winner_id) {
			logger.error("[GameService] No winner_id set!");
			return;
		}

		const winner = this.players.find((p) => p.user_id === this.match.winner_id);
		const loser = this.players.find((p) => p.user_id !== this.match.winner_id);

		console.log(
			`[GameService] Players - Winner: ${winner?.name} (${winner?.user_id}), Loser: ${loser?.name} (${loser?.user_id})`
		);

		if (!winner || !loser) {
			logger.error("[GameService] Winner or loser not found!");
			return;
		}

		try {
			// StatsServiceを使用してゲーム統計を更新
			const room = { game_type: "duel" }; // 仮のroomオブジェクト
			console.log(`[GameService] Calling updateUsersStats for match ${this.match.match_id}`);
			await this.statsService.updateUsersStats(this.match, room as any);

			console.log(
				`[GameService] ✅ Game stats updated successfully: ${winner.name} beat ${loser.name}`
			);
		} catch (error) {
			logger.error("[GameService] ❌ Failed to update game stats:", error);
		}
	}
}
