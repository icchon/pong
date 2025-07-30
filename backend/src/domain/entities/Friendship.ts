import { User } from "./User";

export class Friendship {
    constructor(
        public readonly user1: User, // 申請者
        public readonly user2: User // 対象
        // public status: "pending" | "accepted" | "rejected" = "pending",
        // 許可制にする場合に必要
    ) {}
}
