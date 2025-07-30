import { User } from "./User";

export class GameBase {
    constructor(
        public readonly match_id: number, // Room: room_id
        public winner: User | null = null,
        public status: "waiting" | "in_progress" | "finished" = "waiting",
        public readonly created_at: Date = new Date(),
        public updated_at: Date = new Date(),
        public finished_at: Date | null = null,
    ) {}
}
