import { FastifyReply } from "fastify";
import {
	UserAlreadyInRoomError,
	UserNotFoundError,
	UserIdRequiredError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomNotReadyError,
	RoomFullError,
} from "../../domain/errors";

export class ControllerErrorHandler {
	public handle(error: Error, rep: FastifyReply): FastifyReply {
		if (error instanceof RoomNotFoundError || error instanceof UserNotFoundError) {
			return rep.status(404).send({
				error: "Not Found",
				message: error.message,
			});
		}

		if (
			error instanceof UserAlreadyInRoomError ||
			error instanceof RoomNotReadyError ||
			error instanceof RoomInvalidStateError ||
			error instanceof RoomFullError ||
			error instanceof UserIdRequiredError
		) {
			return rep.status(400).send({
				error: "Bad Request",
				message: error.message,
			});
		}

		console.error("An unexpected error occurred:", error);
		return rep.status(500).send({
			error: "Internal Server Error",
			message: "An unexpected internal error occurred.",
		});
	}
}
