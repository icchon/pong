import type {
	LocalGameState,
	LocalGameBall,
	LocalGamePlayer,
	GameSettings,
	KeyState,
} from "./types";

export const DEFAULT_SETTINGS: GameSettings = {
	ballSpeed: 8,
	paddleSpeed: 10,
	winningScore: 10,
	gameWidth: 700,
	gameHeight: 600,
	paddleWidth: 100,
	paddleHeight: 15,
	ballSize: 15,
};

export function createInitialGameState(): LocalGameState {
	return {
		ball: createInitialBall(),
		players: [
			{
				id: 1,
				x: DEFAULT_SETTINGS.gameWidth / 2 - DEFAULT_SETTINGS.paddleWidth / 2,
				y: 20,
				score: 0,
				name: "Player 1",
			},
			{
				id: 2,
				x: DEFAULT_SETTINGS.gameWidth / 2 - DEFAULT_SETTINGS.paddleWidth / 2,
				y: DEFAULT_SETTINGS.gameHeight - DEFAULT_SETTINGS.paddleHeight - 20,
				score: 0,
				name: "Player 2",
			},
		],
		gameStatus: "waiting",
		winner: null,
		countdown: null,
		showCountdown: false,
	};
}

function createInitialBall(): LocalGameBall {
	const angle = (Math.random() * Math.PI) / 3 + Math.PI / 6;
	const direction = Math.random() > 0.5 ? 1 : -1;

	return {
		x: DEFAULT_SETTINGS.gameWidth / 2,
		y: DEFAULT_SETTINGS.gameHeight / 2,
		dx: Math.cos(angle) * direction,
		dy: Math.sin(angle) * direction,
		speed: DEFAULT_SETTINGS.ballSpeed,
	};
}

export function updateGame(
	state: LocalGameState,
	keyState: KeyState,
	deltaTime: number
): LocalGameState {
	if (state.gameStatus !== "playing") {
		return state;
	}

	const newState = { ...state };

	newState.players = updatePlayers(state.players, keyState, deltaTime);
	newState.ball = updateBall(state.ball, newState.players, deltaTime);

	const goalResult = checkGoals(newState.ball);
	if (goalResult) {
		newState.players[goalResult.scorer - 1].score++;
		newState.ball = createInitialBall();

		if (newState.players[goalResult.scorer - 1].score >= DEFAULT_SETTINGS.winningScore) {
			newState.gameStatus = "finished";
			newState.winner = goalResult.scorer;
		}
	}

	return newState;
}

function updatePlayers(
	players: [LocalGamePlayer, LocalGamePlayer],
	keyState: KeyState,
	deltaTime: number
): [LocalGamePlayer, LocalGamePlayer] {
	const newPlayers: [LocalGamePlayer, LocalGamePlayer] = [{ ...players[0] }, { ...players[1] }];

	const paddleSpeed = DEFAULT_SETTINGS.paddleSpeed * deltaTime;

	// Player 1 controls
	if (keyState.player1Left && newPlayers[0].x > 0) {
		newPlayers[0].x = Math.max(0, newPlayers[0].x - paddleSpeed);
	}
	if (
		keyState.player1Right &&
		newPlayers[0].x < DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.paddleWidth
	) {
		newPlayers[0].x = Math.min(
			DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.paddleWidth,
			newPlayers[0].x + paddleSpeed
		);
	}

	// Player 2 controls
	if (keyState.player2Left && newPlayers[1].x > 0) {
		newPlayers[1].x = Math.max(0, newPlayers[1].x - paddleSpeed);
	}
	if (
		keyState.player2Right &&
		newPlayers[1].x < DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.paddleWidth
	) {
		newPlayers[1].x = Math.min(
			DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.paddleWidth,
			newPlayers[1].x + paddleSpeed
		);
	}

	return newPlayers;
}

function updateBall(
	ball: LocalGameBall,
	players: [LocalGamePlayer, LocalGamePlayer],
	deltaTime: number
): LocalGameBall {
	let newBall = { ...ball };

	newBall.x += newBall.dx * newBall.speed * deltaTime;
	newBall.y += newBall.dy * newBall.speed * deltaTime;

	if (newBall.x <= 0 || newBall.x >= DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.ballSize) {
		newBall.dx = -newBall.dx;
		newBall.x = Math.max(
			0,
			Math.min(DEFAULT_SETTINGS.gameWidth - DEFAULT_SETTINGS.ballSize, newBall.x)
		);
	}

	newBall = checkPaddleCollision(newBall, players);

	return newBall;
}

function checkPaddleCollision(
	ball: LocalGameBall,
	players: [LocalGamePlayer, LocalGamePlayer]
): LocalGameBall {
	let newBall = { ...ball };

	for (const player of players) {
		// Check collision with paddle
		if (
			newBall.x < player.x + DEFAULT_SETTINGS.paddleWidth &&
			newBall.x + DEFAULT_SETTINGS.ballSize > player.x &&
			newBall.y < player.y + DEFAULT_SETTINGS.paddleHeight &&
			newBall.y + DEFAULT_SETTINGS.ballSize > player.y
		) {
			// Calculate hit position (-1 to 1, where 0 is center)
			const ballCenterX = newBall.x + DEFAULT_SETTINGS.ballSize / 2;
			const paddleCenterX = player.x + DEFAULT_SETTINGS.paddleWidth / 2;
			const hitPos = (ballCenterX - paddleCenterX) / (DEFAULT_SETTINGS.paddleWidth / 2);

			// Clamp hit position to [-1, 1]
			const clampedHitPos = Math.max(-1, Math.min(1, hitPos));

			// Calculate bounce angle (max 60 degrees)
			const maxAngle = Math.PI / 3; // 60 degrees
			const bounceAngle = clampedHitPos * maxAngle;

			// Set new direction based on which player hit the ball
			if (player.id === 1) {
				// Player 1 (top) - ball bounces downward
				newBall.dx = Math.sin(bounceAngle);
				newBall.dy = Math.abs(Math.cos(bounceAngle)); // Always positive (downward)
				newBall.y = player.y + DEFAULT_SETTINGS.paddleHeight;
			} else {
				// Player 2 (bottom) - ball bounces upward
				newBall.dx = Math.sin(bounceAngle);
				newBall.dy = -Math.abs(Math.cos(bounceAngle)); // Always negative (upward)
				newBall.y = player.y - DEFAULT_SETTINGS.ballSize;
			}

			// Normalize the direction vector
			const magnitude = Math.sqrt(newBall.dx * newBall.dx + newBall.dy * newBall.dy);
			newBall.dx /= magnitude;
			newBall.dy /= magnitude;

			break;
		}
	}

	return newBall;
}

function checkGoals(ball: LocalGameBall): { scorer: 1 | 2 } | null {
	if (ball.y <= 0) {
		return { scorer: 2 };
	}
	if (ball.y >= DEFAULT_SETTINGS.gameHeight - DEFAULT_SETTINGS.ballSize) {
		return { scorer: 1 };
	}
	return null;
}

export function createKeyState(): KeyState {
	return {
		player1Left: false,
		player1Right: false,
		player2Left: false,
		player2Right: false,
	};
}
