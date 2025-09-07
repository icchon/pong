import { Room } from "../../../domain/entities/Room";
import { User } from "../../../domain/entities/User";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import { JoinRoom } from "../../usecases/user/JoinRoom";
import { IUnitOfWork } from "../../IUnitOfWork";
import { ok, err, Result } from "neverthrow";
import {
	UserAlreadyInRoomError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomFullError,
} from "../../../domain/errors";
import { WsService } from "../../ws/wsService";
import type { RoomStatusData } from "@pong/shared/types/room";

export class RoomService {
	private joinRoom: JoinRoom;

	constructor(
		private uow: IUnitOfWork,
		private roomRepository: IRoomRepository,
		private wsService: WsService
	) {
		this.joinRoom = new JoinRoom(this.roomRepository);
	}

	public broadcastRoomStatus(room: Room): void {
		const roomStatusData: RoomStatusData = {
			players: room.participants.map((participant) => ({
				id: participant.user_id.toString(),
				name: participant.name,
			})),
		};

		const message = {
			type: "room.status",
			data: roomStatusData,
		};

		console.log(`Broadcasting room.status for room ${room.room_id}:`, roomStatusData);
		this.wsService.broadcast(JSON.stringify(message));
	}

	public async joinOrCreateDuelRandomMatch(
		user: User
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Attempting to join or create a random duel match for user: ${user.name}`);
		if (this.wsService.isUserConnected(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			const room: Room | null = await this.roomRepository.findDuelRandomRoom();
			if (room) {
				await this.joinRoom.execute(room.room_id, user);

				// Get updated room with participants
				const updatedRoom = await this.roomRepository.findByRoomId(room.room_id);
				if (updatedRoom) {
					// Broadcast room.status to all clients
					this.broadcastRoomStatus(updatedRoom);
				}

				return ok(room);
			}

			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, true);
			console.log(`${user.name}: created new random duel room: ${newRoom.room_id}`);

			await this.joinRoom.execute(newRoom.room_id, user);

			this.uow.commit();

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(newRoom.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients
				this.broadcastRoomStatus(updatedRoom);
			}

			return ok(newRoom);
		} catch (error) {
			this.uow.rollback();
			console.error("Failed db operation:", error);
			return err(Error("Failed to join or create random duel match"));
		}
	}

	public async createCustomDuelRoom(
		user: User
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Creating custom duel room for user: ${user.name}`);
		if (this.wsService.isUserConnected(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create("duel", 2, true);
			console.log(`${user.name}: created new custom duel room: ${newRoom.room_id}`);

			await this.joinRoom.execute(newRoom.room_id, user);

			this.uow.commit();

			// Get updated room with participants
			const updatedRoom = await this.roomRepository.findByRoomId(newRoom.room_id);
			if (updatedRoom) {
				// Broadcast room.status to all clients
				this.broadcastRoomStatus(updatedRoom);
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
		user: User
	): Promise<
		Result<
			Room,
			RoomNotFoundError | RoomInvalidStateError | UserAlreadyInRoomError | RoomFullError
		>
	> {
		try {
			if (this.wsService.isUserConnected(user.user_id)) {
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

			// Broadcast room.status to all clients
			this.broadcastRoomStatus(room);

			return ok(room);
		} catch (error) {
			console.error(`Critical error on updating room:`, error);
			return err(new Error("Critical error on updating room"));
		}
	}

	public async createTournamentRoom(
		user: User
	): Promise<Result<Room, UserAlreadyInRoomError | Error>> {
		console.log(`Creating tournament room for user: ${user.name}`);
		if (this.wsService.isUserConnected(user.user_id)) {
			console.log(`${user.name} is already connected to a room.`);
			return err(new UserAlreadyInRoomError());
		}

		try {
			this.uow.begin();

			const newRoom = await this.roomRepository.create("tournament", 8, false);
			console.log(`${user.name}: created new tournament room: ${newRoom.room_id}`);

			this.joinRoom.execute(newRoom.room_id, user);

			this.uow.commit();

			// Broadcast room.status to all clients
			this.broadcastRoomStatus(newRoom);

			return ok(newRoom);
		} catch (error) {
			console.error("Failed to create tournament room:", error);
			this.uow.rollback();
			return err(Error("Failed to create tournament room"));
		}
	}
}