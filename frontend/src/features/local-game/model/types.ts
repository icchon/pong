export interface LocalGameBall {
	x: number;
	y: number;
	dx: number;
	dy: number;
	speed: number;
}

export interface LocalGamePlayer {
	id: 1 | 2;
	x: number;
	y: number;
	score: number;
	name: string;
}

export interface LocalGameState {
	ball: LocalGameBall;
	players: [LocalGamePlayer, LocalGamePlayer];
	gameStatus: "waiting" | "countdown" | "playing" | "paused" | "finished";
	winner: 1 | 2 | null;
	countdown: number | "Go" | null;
	showCountdown: boolean;
}

export interface GameSettings {
	ballSpeed: number;
	paddleSpeed: number;
	winningScore: number;
	gameWidth: number;
	gameHeight: number;
	paddleWidth: number;
	paddleHeight: number;
	ballSize: number;
}

export interface KeyState {
	player1Left: boolean;
	player1Right: boolean;
	player2Left: boolean;
	player2Right: boolean;
}

export type GameAction =
	| { type: "START_GAME" }
	| { type: "PAUSE_GAME" }
	| { type: "RESUME_GAME" }
	| { type: "RESET_GAME" }
	| { type: "RESTART_GAME" }
	| { type: "UPDATE_GAME"; deltaTime: number }
	| { type: "START_COUNTDOWN" }
	| { type: "UPDATE_COUNTDOWN"; countdown: number | "Go" | null }
	| { type: "END_COUNTDOWN" }
	| { type: "KEY_DOWN"; key: string }
	| { type: "KEY_UP"; key: string }
	| { type: "GOAL_SCORED"; player: 1 | 2 };
