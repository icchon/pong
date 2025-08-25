import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { ConnectionManager } from "./ConnectionManager";
import { JoinRoom } from "../../usecases/user/JoinRoom";
import { IUnitOfWork } from "../../IUnitOfWork";
import { ok, err, Result } from "neverthrow";
import {
	UserAlreadyInRoomError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomFullError,
} from "../../../domain/errors";

export class RoomService {
	private joinRoom: JoinRoom;

	constructor(
		private uow: IUnitOfWork,
		private roomRepository: IRoomRepository,
		private connectionManager: ConnectionManager
	) {
		this.joinRoom = new JoinRoom(this.roomRepository);
	}

	public async joinOrCreateDuelRandomMatch(
		user: User,
		websocket?: any
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Attempting to join or create a random duel match for user: ${user.name}`);
		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			const room: Room | null = await this.roomRepository.findDuelRandomRoom();
			if (room) {
				this.joinRoom.execute(room.room_id, user);
				/**
				 * 既存の部屋に参加するためのWebSocket接続を確立する
				 */
				this.connectionManager.add(user.user_id, websocket);
				if (websocket && room) {
					this.notifyRoomStatus(room);
				}
				return ok(room);
			}

			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, true);
			console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);

			this.joinRoom.execute(newRoom.room_id, user);
			/**
			 * 新しい部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, websocket);
			if (websocket && newRoom) {
				this.notifyRoomStatus(newRoom);
			}

			this.uow.commit();
			return ok(newRoom);
		} catch (error) {
			this.uow.rollback();
			console.error("Failed db operation:", error);
			return err(Error("Failed to join or create random duel match"));
		}
	}

	public async createCustomDuelRoom(
		user: User,
		websocket?: any
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Creating custom duel room for user: ${user.name}`);
		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, true);
			console.log(`${user.name}: created new custom duel room: ${newRoom.room_id}`);

			this.joinRoom.execute(newRoom.room_id, user);

			this.uow.commit();
			/**
			 * 新しい部屋に参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, websocket);
			if (websocket && newRoom) {
				this.notifyRoomStatus(newRoom);
			}
			return ok(newRoom);
		} catch (error) {
			console.error("Failed to create custom duel room:", error);
			this.uow.rollback();
			return err(Error("Failed to create custom duel room"));
		}
	}

	public async joinCustomRoomByMatchingId(
		matchingId: number,
		gameType: string,
		user: User,
		websocket?:any
	): Promise<
		Result<
			Room,
			RoomNotFoundError | RoomInvalidStateError | UserAlreadyInRoomError | RoomFullError
		>
	> {
		try {
			if (this.connectionManager.find(user.user_id)) {
				console.log(`${user.name} is already connected to a room.`);
				return err(new UserAlreadyInRoomError());
			}

			const room: Room | null = await this.roomRepository.findByMatchingId(
				matchingId,
				gameType
			);
			if (!room) {
				return err(new RoomNotFoundError(`Matching id is not found: ${matchingId}`));
			}
			if (room.status !== "waiting") {
				return err(
					new RoomInvalidStateError(`Room is not in waiting state: ${matchingId}`)
				);
			}
			if (room.isFull()) {
				return err(new RoomFullError(`Room is full: ${matchingId}`));
			}

			this.joinRoom.execute(room.room_id, user);
			/**
			 * 新しいトーナメントルームに参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, websocket);
			if (websocket && room) {
				this.notifyRoomStatus(room);
			}

			return ok(room);
		} catch (error) {
			console.error(`Critical error on updating room:`, error);
			return err(new Error("Critical error on updating room"));
		}
	}

	public async createTournamentRoom(
		user: User,
		websocket?:any
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Creating tournament room for user: ${user.name}`);
		if (this.connectionManager.find(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create("tournament", 8, false);
			console.log(`${user.name}: created new tournament room: ${newRoom.room_id}`);

			this.joinRoom.execute(newRoom.room_id, user);
			/**
			 * 新しいトーナメントルームに参加するためのWebSocket接続を確立する
			 */
			this.connectionManager.add(user.user_id, websocket);
			if (websocket && newRoom) {
				this.notifyRoomStatus(newRoom);
			}

			this.uow.commit();
			return ok(newRoom);
		} catch (error) {
			console.error("Failed to create tournament room:", error);
			this.uow.rollback();
			return err(Error("Failed to create tournament room"));
		}
	}

	private notifyRoomStatus(room: Room): void {
		const roomStatusMessage = JSON.stringify({
			type: "room.status",
			data: {
				players: room.participants.map(user => ({
					id: user.user_id.toString(),
					name: user.name
				}))
			}
		});

		// 参加者全員に状態通知
		room.participants.forEach(user => {
			const userSocket = this.connectionManager.find(user.user_id);
			if (userSocket) {
				userSocket.send(roomStatusMessage);
			}
		});
	}
}
