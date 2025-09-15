import { FastifyReply } from "fastify";
import {
	UserAlreadyInRoomError,
	UserNotFoundError,
	UserIdRequiredError,
	GameTypeNotFoundError,
	RoomNotFoundError,
	RoomInvalidStateError,
	RoomNotReadyError,
	RoomFullError,
	InvalidPaginationError,
} from "../../domain/errors";
import logger from "../../infrastructure/logging/logging";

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
			error instanceof UserIdRequiredError ||
			error instanceof GameTypeNotFoundError ||
			error instanceof InvalidPaginationError
		) {
			return rep.status(400).send({
				error: "Bad Request",
				message: error.message,
			});
		}

		logger.error("An unexpected error occurred:", error);
		return rep.status(500).send({
			error: "Internal Server Error",
			message: "An unexpected internal error occurred.",
		});
	}
}
