import winston from "winston";
import { createLogger, format, transports } from "winston";
import ecsFormat from "@elastic/ecs-winston-format";

// 環境に応じたログレベル設定
const getLogLevel = (): string => {
	const env = process.env.NODE_ENV || "development";
	switch (env) {
		case "production":
			return "warn";
		case "development":
			return "debug";
		case "test":
			return "error";
		default:
			return "info";
	}
};

const logger = createLogger({
	level: getLogLevel(),
	format: ecsFormat({ convertReqRes: true }),
	defaultMeta: {
		type: "application",
		service: "pong-api",
		version: "1.0.0",
		environment: process.env.NODE_ENV || "development",
	},
	transports: [
		// エラーログ（本番・開発・テスト全て）
		new transports.File({
			filename: "logs/error.log",
			level: "error",
			maxsize: 50 * 1024 * 1024, // 50MB
			maxFiles: 5,
		}),
		// 警告ログ（本番・開発）
		new transports.File({
			filename: "logs/warn.log",
			level: "warn",
			maxsize: 20 * 1024 * 1024, // 20MB
			maxFiles: 3,
		}),
		// 情報ログ（開発のみ）
		new transports.File({
			filename: "logs/info.log",
			level: "info",
			maxsize: 100 * 1024 * 1024, // 100MB
			maxFiles: 2,
		}),
		// デバッグログ（開発のみ）
		new transports.File({
			filename: "logs/debug.log",
			level: "debug",
			maxsize: 50 * 1024 * 1024, // 50MB
			maxFiles: 1,
		}),
		// コンソール出力
		new winston.transports.Console({
			format: winston.format.combine(
				winston.format.colorize(),
				winston.format.simple()
			),
		}),
	],
});

export default logger;
