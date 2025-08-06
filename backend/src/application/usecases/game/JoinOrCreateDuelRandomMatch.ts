// import { Room } from "../../../domain/entities/Room";
// import { GameSetting } from "../../../domain/game/GameSetting";
// import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
// import { User } from "../../../domain/entities/User";

// class JoinOrCreateDuelRandomMatch {
//     constructor(private roomRepository: IRoomRepository) {}

//     async execute(user: User): Promise<Room> {
//         // ランダムで、参加者が@のルーム検索
//         // ルームが見つかった場合はそのルームに参加する
//         // ルームが見つからない場合は新しいランダムduelを作成する
//         // 新しく作成したルームに参加する

//         console.log("Searching for random duel room...");
//         const randomDuelRoomId: number | null = await this.roomRepository.findDuelRandomRoom();
//         if (randomDuelRoomId) {
//             const room
//             const room: Room = await 
//             return room;
//         }

//         // 部屋が見つからない場合ランダムduelを作成する
//         room = new Room(
//             0, // room_id will be set by the repository
//             true, // is_random
//             "duel", // game_type
//             2, // max_participants
//             new GameSetting(), // game_setting
//         );

//         console.log("Creating new random duel room:", room);
//         return this.roomRepository.create(room);
//     };
// }

