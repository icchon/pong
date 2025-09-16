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
	private tournamentBroadcaster?: (message: string) => void; // トーナメント全体へのブロードキャスト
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
		private onGameEnd: (match?: Match) => void,
		private statsService?: StatsService,
		private matchRepository?: IMatchRepository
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
		if (this.match.status !== "in_progress") return;
		const remainingPlayer = this.players.find((p) => p.user_id !== disconnectingUserId);
		if (remainingPlayer) {
			await this.finishGame(remainingPlayer, "disconnect");
		}
		this.stopGame();
	}

	// トーナメント用のブロードキャスト関数を設定
	public setTournamentBroadcaster(broadcaster: (message: string) => void): void {
		this.tournamentBroadcaster = broadcaster;
	}

	public handlePlayerInput(input: PlayerInput): void {
		console.log(
			`[GameService] handlePlayerInput called: playerId=${input.playerId}, type=${input.type}, keycode=${input.keycode}`
		);

		const playerIndex = this.players.findIndex((p) => p.user_id === input.playerId);
		if (playerIndex === -1) {
			console.log(`[GameService] Player not found: ${input.playerId}`);
			return;
		}

		let move: "left" | "right" | "none" = "none";
		if (input.type === "keydown") {
			if (input.keycode === 37) move = "left";
			if (input.keycode === 39) move = "right";
		} else if (input.type === "keyup") {
			// キーが離された時は移動を停止
			move = "none";
		}

		console.log(`[GameService] Player ${playerIndex + 1} move direction: ${move}`);

		if (playerIndex === 0) {
			this.player1MoveDirection = move;
		} else {
			this.player2MoveDirection = move;
		}
	}

	public async handleSurrender(surrenderingUserId: number): Promise<void> {
		console.log(
			`[GameService] handleSurrender called for user ${surrenderingUserId}, match status: ${this.match.status}`
		);

		if (this.match.status !== "in_progress") {
			console.log(
				`[GameService] Surrender aborted - match not in progress: ${this.match.status}`
			);
			return;
		}

		const winner = this.players.find((p) => p.user_id !== surrenderingUserId);
		console.log(
			`[GameService] Winner found:`,
			winner ? `${winner.user_id}:${winner.name}` : "null"
		);

		if (winner) {
			console.log(`[GameService] Calling finishGame with winner ${winner.user_id}`);
			await this.finishGame(winner, "surrender");
			console.log(`[GameService] finishGame completed`);
		}

		console.log(`[GameService] Calling stopGame`);
		this.stopGame();
		console.log(`[GameService] handleSurrender completed`);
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

		return { x, y };
	}

	private initializeBall(): Ball {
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
		this.ball.pos.x = GameService.GAME_WIDTH / 2 - GameService.BALL_SIZE / 2;
		this.ball.pos.y = GameService.GAME_HEIGHT / 2 - GameService.BALL_SIZE / 2;

		// 新しいランダム方向を生成
		const direction = this.getRandomDirection();
		this.ball.direction.x = direction.x;
		this.ball.direction.y = direction.y;
	}

	public async updateState(deltaTime: number): Promise<void> {
		const dt = deltaTime / (1000 / 60);

		// 座標ログ削除済み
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

		if (p1YCheck && p1XCheck) {
			this.ball.direction.y = this.gameSetting.ball_speed; // 下向きに跳ね返す（設定速度で正の値）
			this.ball.pos.y = p1Paddle.y + GameService.PADDLE_HEIGHT + 1; // パドルの下に配置
		}

		// Player2パドル（下側）との衝突判定詳細チェック
		const p2YCheck =
			ball.direction.y > 0 &&
			ball.pos.y + GameService.BALL_SIZE >= p2Paddle.y &&
			ball.pos.y <= p2Paddle.y + GameService.PADDLE_HEIGHT;
		const p2XCheck =
			ball.pos.x + GameService.BALL_SIZE > p2Paddle.x &&
			ball.pos.x < p2Paddle.x + GameService.PADDLE_WIDTH;

		if (p2YCheck && p2XCheck) {
			this.ball.direction.y = -this.gameSetting.ball_speed; // 上向きに跳ね返す（設定速度で負の値）
			this.ball.pos.y = p2Paddle.y - GameService.BALL_SIZE - 1; // パドルの上に配置
		}

		// スコアリング判定を衝突判定の後に行う
		// Player1が得点（ボールが下の境界を超えた）
		if (this.ball.pos.y >= GameService.GAME_HEIGHT - GameService.BALL_SIZE) {
			this.player1Score++;
			await this.checkForWinner();
			if (this.match.status !== "finished") {
				this.resetBall();
			}
			return; // スコア後は以降の処理をスキップ
		}

		// Player2が得点（ボールが上の境界を超えた）
		if (this.ball.pos.y <= 0) {
			this.player2Score++;
			await this.checkForWinner();
			if (this.match.status !== "finished") {
				this.resetBall();
			}
			return; // スコア後は以降の処理をスキップ
		}
	}

	private async checkForWinner(): Promise<void> {
		if (this.player1Score >= GameService.WINNING_SCORE) {
			await this.finishGame(this.players[0], "score");
		} else if (this.player2Score >= GameService.WINNING_SCORE) {
			await this.finishGame(this.players[1], "score");
		}
	}

	private notifyGameStart(): void {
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

		if (this.tournamentBroadcaster && message.type === "game.render") {
			// トーナメント試合の場合：全参加者に配信
			this.tournamentBroadcaster(messageString);
		} else {
			// 通常のDuel試合の場合：プレイヤーのみに配信
			for (const player of this.players) {
				const sent = this.wsService.sendMessageToUser(player.user_id, messageString);
				if (!sent) {
					console.warn(
						`[GameService] No socket found for player ${player.user_id}. Cannot send message.`
					);
				}
			}
		}

		// game.start, game.endは常にプレイヤーに送信
		if (message.type !== "game.render") {
			for (const player of this.players) {
				const sent = this.wsService.sendMessageToUser(player.user_id, messageString);
				if (!sent) {
					console.warn(
						`[GameService] No socket found for player ${player.user_id}. Cannot send message.`
					);
				}
			}
		}
	}

	public getGameState(): GameRenderData | null {
		// ゲームが終了している場合はnullを返す
		if (this.match.status === "finished") {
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
		console.log(
			`[GameService] finishGame called - winner: ${winner.user_id}:${winner.name}, reason: ${reason}`
		);

		// スコアをMatchに反映
		this.match.updateScore(this.player1Score, this.player2Score);
		console.log(
			`[GameService] Updating match score before finish: ${this.match.player1_score}-${this.match.player2_score}`
		);

		// マッチを終了状態にする
		console.log(`[GameService] Finishing match ${this.match.match_id}`);
		this.match.finish(winner);

		// Matchをデータベースに保存
		if (this.matchRepository) {
			try {
				// match_id が 0 の場合は新規作成として扱う
				if (this.match.match_id === 0) {
					// 現状では update のみ実装されているため、ログを出力してスキップ
				} else {
					await this.matchRepository.update(this.match);
				}
			} catch (error) {
				console.error("[GameService] Failed to update match:", error);
			}
		}

		// 統計情報を更新
		await this.recordGameResult();

		// 終了通知
		this.notifyEndGame(reason);

		// ゲーム終了コールバック
		console.log(`[GameService] Calling onGameEnd callback with match ${this.match.match_id}`);
		this.onGameEnd(this.match);
		console.log(`[GameService] onGameEnd callback completed`);
	}

	private async recordGameResult(): Promise<void> {
		if (!this.statsService) {
			return;
		}

		if (!this.match.winner_id) {
			return;
		}

		const winner = this.players.find((p) => p.user_id === this.match.winner_id);
		const loser = this.players.find((p) => p.user_id !== this.match.winner_id);

		if (!winner || !loser) {
			return;
		}

		try {
			// StatsServiceを使用してゲーム統計を更新（トーナメントでも更新する）
			const gameType = this.tournamentBroadcaster ? "tournament" : "duel";
			const room = { game_type: gameType };

			console.log(
				`[GameService] Updating stats for ${gameType} match ${this.match.match_id}`
			);
			await this.statsService.updateUsersStats(this.match, room as any);

			console.log(
				`[GameService] Stats updated successfully for ${gameType} match ${this.match.match_id}`
			);
		} catch (error) {
			console.error("[GameService] Failed to record game result:", error);
		}
	}
}
