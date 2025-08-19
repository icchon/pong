import winston from "winston";
import { createLogger, format, transports } from "winston";
import ecsFormat from "@elastic/ecs-winston-format";

const logger = createLogger({
	level: "info",
	format: ecsFormat({ convertReqRes: true }),
	defaultMeta: {
		type: "application",
		service: "pong-api",
		version: "1.0.0",
		environment: process.env.NODE_ENV || "development",
	},
	transports: [
		new transports.File({
			filename: "logs/error.log",
			level: "error",
		}),
		new winston.transports.File({
			filename: "logs/info.log",
			level: "info",
		}),
		new winston.transports.Console(),
	],
});

export default logger;
