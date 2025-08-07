export class GameSetting {
    constructor(
        public room_id: number | null = null,
        public ball_speed: number = 5,
    ) {
        if (ball_speed <= 0) {
            throw new Error("Ball speed must be a positive number");
        }
    }

    public updateBallSpeed(speed: number): void {
        if (speed <= 0) {
            throw new Error("Ball speed must be a positive number");
        }
        this.ball_speed = speed;
    }
}