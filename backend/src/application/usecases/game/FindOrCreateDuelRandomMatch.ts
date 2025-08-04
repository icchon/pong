import { Room } from "../../../domain/entities/Room";
import { GameSetting } from "../../../domain/game/GameSetting";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";

class FindOrCreateDuelRandomMatch {
    constructor(private roomRepository: IRoomRepository) {}

    async execute(): Promise<Room> {
        //sqlでランダムなルームを取得
        let room: Room = await this.roomRepository.findDuelRandomRoom();
        if (room) {
            return room;
        }

        // 部屋が見つからない場合ランダムduelを作成する
        room = new Room(
            0, // room_id will be set by the repository
            true, // is_random
            "duel", // game_type
            2, // max_participants
            new GameSetting(), // game_setting
        );

        console.log("Creating new random duel room:", room);
        return this.roomRepository.create(room);
    };
}

