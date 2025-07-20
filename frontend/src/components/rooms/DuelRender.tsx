import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { DuelGameFinishPopup } from "../popups/DuelGameFinishPopup";

const GAME_WIDTH = 600;
const PADDLE_HEIGHT = 15;
const PADDLE_WIDTH = 100;
const BALL_SIZE = 15;

export const DuelRender = () => {
    const navigate = useNavigate();
    const [gameHeight, setGameHeight] = useState(window.innerHeight);
    // ボールの位置
    const [ballPosition, setBallPosition] = useState<{ x: number, y: number }>({ x: GAME_WIDTH / 2 - BALL_SIZE / 2, y: gameHeight / 2 - BALL_SIZE / 2 });
    // ボールの速度(向き)
    const [ballVelocity, setBallVelocity] = useState<{ dx: number; dy: number }>({ dx: 5, dy: 5 });
    // パドルの位置
    const [paddleX, setPaddleX] = useState<number>(GAME_WIDTH / 2 - PADDLE_WIDTH / 2);
    // スコアの状態
    const [score, setScore] = useState<{ player1: number; player2: number }>({ player1: 0, player2: 0 });
    const [isFinished, setIsFinished] = useState<boolean>(false);

    // TODO: wsでkeyをサーバに送信
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        setPaddleX((prevState) => {
            switch (event.key) {
                case "ArrowLeft":
                    // プレイヤー1のパドルを左に移動
                    console.log("Left key pressed");
                    return Math.max(prevState - 10, 0);
                case "ArrowRight":
                    // プレイヤー1のパドルを右に移動
                    console.log("Right key pressed");
                    return Math.min(prevState + 10, GAME_WIDTH - PADDLE_WIDTH);
                default:
                    return prevState; // 他のキーは無視
            }
        });
    }, [])

    // イベントハンドラ
    useEffect(() => {
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        }
    }, [handleKeyDown]);

    // 画面の縦サイズ調整(仮)
    useEffect(() => {
        const handleResize = () => {
            setGameHeight(window.innerHeight);
        };

        window.addEventListener("resize", handleResize);
        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    useEffect(() => {
        if (isFinished) {
            console.log("ゲームが終了しました。");
            return;
        }
        const gameInterval = setInterval(() => {
            setBallPosition(prevPos => {
            let newDx: number = ballVelocity.dx;
            let newDy: number = ballVelocity.dy;

            let newX: number = prevPos.x + newDx;
            let newY: number = prevPos.y + newDy;

            // 1. 壁との衝突判定 (左右)
            if (newX <= 0 || newX >= GAME_WIDTH - BALL_SIZE) {
            newDx = -newDx;
            }

            if (newY <= PADDLE_HEIGHT && newX > GAME_WIDTH / 2 - PADDLE_WIDTH / 2 && newX < GAME_WIDTH / 2 + PADDLE_WIDTH / 2) {
                console.log("上パドルに衝突");
                newDy = -newDy;
            }
            if (newY >= gameHeight - PADDLE_HEIGHT - BALL_SIZE && newX > paddleX && newX < paddleX + PADDLE_WIDTH) {
                console.log("下パドルに衝突");
                newDy = -newDy;
            }

            // 3. ゴール判定 (上下の壁)
            if (newY <= 0 || newY >= gameHeight - BALL_SIZE) {
                // スコアを更新
                if (newY <= 0) {
                    setScore(prevScore => ({ ...prevScore, player2: prevScore.player2 + 1 }));
                    console.log("Player 2 scores!");
                }
                else {
                    setScore(prevScore => ({ ...prevScore, player1: prevScore.player1 + 1 }));
                    console.log("Player 1 scores!");
                }
                if (score.player1 >= 10 || score.player2 >= 10) {
                    setIsFinished(true);
                    console.log("ゲーム終了");
                }
                // ボールを中央にリセット
                newX = GAME_WIDTH / 2 - BALL_SIZE / 2;
                newY = gameHeight / 2 - BALL_SIZE / 2;
                // ボールの向きをリセット
                newDx = 5;
                newDy = 5;
            }
            setBallVelocity({ dx: newDx, dy: newDy });
            return { x: newX, y: newY };
        })}, 1000 / 60); // 60 FPSで更新

        return () => clearInterval(gameInterval);
    }, [ballPosition, ballVelocity, paddleX, gameHeight, score, isFinished]);

    return (
        <>
            <div className="bg-orange-200" style={{ width: GAME_WIDTH, height: gameHeight, position: "relative", overflow: "hidden" }}>
                <div className="paddle" style={{top: 0, left: GAME_WIDTH / 2 - PADDLE_WIDTH / 2, width: PADDLE_WIDTH, height: PADDLE_HEIGHT, position: "absolute", backgroundColor: "blue"}} />
                <div className="paddle" style={{bottom: 0, left: paddleX, width: PADDLE_WIDTH, height: PADDLE_HEIGHT, position: "absolute", backgroundColor: "red"}} />
                <div className="ball" style={{left: ballPosition.x, top: ballPosition.y, width: BALL_SIZE, height: BALL_SIZE, position: "absolute", backgroundColor: "black", borderRadius: "50%"}} />
                <div style={{position: "absolute", top: 10, left: 10, color: "black"}}>
                    GameScore <br/>
                    Player 1: {score.player1} <br/>
                    Player 2: {score.player2} <br/>
                </div>
                { isFinished && <DuelGameFinishPopup />} 
            </div>
        </>
    );
};
