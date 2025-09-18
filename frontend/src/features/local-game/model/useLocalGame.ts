import { useReducer, useEffect, useRef, useCallback } from "react";
import type { LocalGameState, GameAction, KeyState } from "./types";
import { createInitialGameState, updateGame, createKeyState } from "./gameEngine";

function createGameReducer(keyStateRef: React.MutableRefObject<KeyState>) {
	return function gameReducer(state: LocalGameState, action: GameAction): LocalGameState {
		switch (action.type) {
			case "START_GAME":
				return {
					...createInitialGameState(),
					gameStatus: "countdown",
					countdown: 3,
					showCountdown: true,
				};
			case "START_COUNTDOWN":
				return {
					...state,
					gameStatus: "countdown",
					countdown: 3,
					showCountdown: true,
				};
			case "UPDATE_COUNTDOWN":
				return {
					...state,
					countdown: action.countdown,
				};
			case "END_COUNTDOWN":
				return {
					...state,
					gameStatus: "playing",
					countdown: null,
					showCountdown: false,
				};
			case "PAUSE_GAME":
				return {
					...state,
					gameStatus: "paused",
				};
			case "RESUME_GAME":
				return {
					...state,
					gameStatus: "playing",
				};
			case "RESET_GAME":
				return createInitialGameState();
			case "RESTART_GAME":
				return {
					...createInitialGameState(),
					gameStatus: "countdown",
					countdown: 3,
					showCountdown: true,
				};
			case "UPDATE_GAME":
				return updateGame(state, keyStateRef.current, action.deltaTime);
			default:
				return state;
		}
	};
}

export function useLocalGame() {
	const keyStateRef = useRef<KeyState>(createKeyState());
	const gameReducer = createGameReducer(keyStateRef);
	const [gameState, dispatch] = useReducer(gameReducer, createInitialGameState());
	const animationFrameRef = useRef<number | null>(null);
	const lastTimeRef = useRef<number>(0);

	const handleKeyDown = useCallback((event: KeyboardEvent) => {
		const key = event.key;
		switch (key) {
			case "a":
			case "A":
				keyStateRef.current.player1Left = true;
				break;
			case "d":
			case "D":
				keyStateRef.current.player1Right = true;
				break;
			case "ArrowLeft":
				keyStateRef.current.player2Left = true;
				break;
			case "ArrowRight":
				keyStateRef.current.player2Right = true;
				break;
		}
		event.preventDefault();
	}, []);

	const handleKeyUp = useCallback((event: KeyboardEvent) => {
		const key = event.key;
		switch (key) {
			case "a":
			case "A":
				keyStateRef.current.player1Left = false;
				break;
			case "d":
			case "D":
				keyStateRef.current.player1Right = false;
				break;
			case "ArrowLeft":
				keyStateRef.current.player2Left = false;
				break;
			case "ArrowRight":
				keyStateRef.current.player2Right = false;
				break;
		}
		event.preventDefault();
	}, []);

	const gameLoop = useCallback(
		(currentTime: number) => {
			if (lastTimeRef.current === 0) {
				lastTimeRef.current = currentTime;
			}

			const deltaTime = Math.min((currentTime - lastTimeRef.current) / 16.67, 2);
			lastTimeRef.current = currentTime;

			dispatch({ type: "UPDATE_GAME", deltaTime });

			if (gameState.gameStatus === "playing") {
				animationFrameRef.current = requestAnimationFrame(gameLoop);
			}
		},
		[gameState.gameStatus]
	);

	const startGame = useCallback(() => {
		dispatch({ type: "START_GAME" });
	}, []);

	const pauseGame = useCallback(() => {
		dispatch({ type: "PAUSE_GAME" });
	}, []);

	const resumeGame = useCallback(() => {
		dispatch({ type: "RESUME_GAME" });
	}, []);

	const resetGame = useCallback(() => {
		dispatch({ type: "RESET_GAME" });
		keyStateRef.current = createKeyState();
		if (animationFrameRef.current) {
			cancelAnimationFrame(animationFrameRef.current);
		}
		lastTimeRef.current = 0;
	}, []);

	const restartGame = useCallback(() => {
		dispatch({ type: "RESTART_GAME" });
		keyStateRef.current = createKeyState();
		lastTimeRef.current = 0;
	}, []);

	useEffect(() => {
		if (gameState.gameStatus === "playing" && !animationFrameRef.current) {
			lastTimeRef.current = 0;
			animationFrameRef.current = requestAnimationFrame(gameLoop);
		} else if (gameState.gameStatus !== "playing" && animationFrameRef.current) {
			cancelAnimationFrame(animationFrameRef.current);
			animationFrameRef.current = null;
		}

		return () => {
			if (animationFrameRef.current) {
				cancelAnimationFrame(animationFrameRef.current);
			}
		};
	}, [gameState.gameStatus, gameLoop]);

	// Countdown timer effect
	useEffect(() => {
		if (gameState.gameStatus === "countdown" && typeof gameState.countdown === "number") {
			let currentCount = gameState.countdown;
			const timer = setInterval(() => {
				currentCount -= 1;
				if (currentCount > 0) {
					dispatch({ type: "UPDATE_COUNTDOWN", countdown: currentCount });
				} else {
					dispatch({ type: "UPDATE_COUNTDOWN", countdown: "Go" });
					setTimeout(() => {
						dispatch({ type: "END_COUNTDOWN" });
					}, 1000);
					clearInterval(timer);
				}
			}, 1000);

			return () => clearInterval(timer);
		}
	}, [gameState.gameStatus, gameState.countdown]);

	useEffect(() => {
		window.addEventListener("keydown", handleKeyDown);
		window.addEventListener("keyup", handleKeyUp);

		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			window.removeEventListener("keyup", handleKeyUp);
		};
	}, [handleKeyDown, handleKeyUp]);

	return {
		gameState,
		startGame,
		pauseGame,
		resumeGame,
		resetGame,
		restartGame,
	};
}
