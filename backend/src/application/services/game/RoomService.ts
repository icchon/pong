import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { ConnectionManager } from "./ConnectionManager";
import { JoinRoom } from "../../usecases/user/JoinRoom";
import {
	UserAlreadyInRoomError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomFullError,
} from "../../../domain/errors";
import { ok, err, Result } from "neverthrow";

export class RoomService {
	private joinRoom: JoinRoom;

	constructor(
		private roomRepository: IRoomRepository,
		private connectionManager: ConnectionManager
	) {
		this.joinRoom = new JoinRoom(this.roomRepository);
	}

	public async joinOrCreateDuelRandomMatch(user: User): Promise<Room> {
		console.log(`Attempting to join or create a random duel match for user: ${user.name}`);

		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			throw new UserAlreadyInRoomError(); // ユーザーが既にルームに接続されている場合はエラーを投げる
		}
		const room: Room | null = await this.roomRepository.findDuelRandomRoom();

		if (room) {
			this.joinRoom.execute(room.room_id, user);
			/**
			 * 既存の部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, null); // null -> ws?
			return room;
		}

		try {
			const newRoom = await this.roomRepository.create("duel", 2, true);
			console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);

			this.joinRoom.execute(newRoom.room_id, user);
			/**
			 * 新しい部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, null); // null -> ws?

			return newRoom;
		} catch (error) {
			throw new Error("Failed to create a new room for the user.");
		}
	}

	public async createCustomDuelRoom(user: User): Promise<Result<Room, UserAlreadyInRoomError>> {
		console.log(`Creating custom duel room for user: ${user.name}`);
		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		const newRoom = await this.roomRepository.create("duel", 2, true);
		console.log(`${user.name}: created new custom duel room: ${newRoom.room_id}`);

		this.joinRoom.execute(newRoom.room_id, user);
		/**
		 * 新しい部屋に参加するためのWebSocket接続を確立する
		 */
		this.connectionManager.add(user.user_id, null); // null -> ws?
		return ok(newRoom);
	}

	public async joinCustomRoomByMatchingId(
		matchingId: number,
		gameType: string,
		user: User
	): Promise<
		Result<
			Room,
			RoomNotFoundError | RoomInvalidStateError | UserAlreadyInRoomError | RoomFullError
		>
	> {
		let room: Room | null;
		try {
			if (this.connectionManager.find(user.user_id)) {
				console.log(`${user.name} is already connected to a room.`);
				return err(new UserAlreadyInRoomError());
			}

			room = await this.roomRepository.findByMatchingId(matchingId, gameType);
			if (!room) {
				return err(new RoomNotFoundError(String(matchingId)));
			}
			if (room.status !== "waiting") {
				return err(
					new RoomInvalidStateError(`Room is not in waiting state: ${matchingId}`)
				);
			}

			const addParticipantResult = room.addParticipant(user);
			if (addParticipantResult.isErr()) {
				return err(new RoomFullError("Room is full, cannot add participant"));
			}

			await this.roomRepository.update(room);
		} catch (error) {
			console.error(`Critical error on updating room:`, error);
			return err(new Error("Critical error on updating room"));
		}

		return ok(room);
	}
}
