// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteMatchRepository } from "./infrastructure/database/repositories/SqliteMatchRepository";
import { SqliteRoomRepository } from "./infrastructure/database/repositories/SqliteRoomRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteMfaRepository } from "./infrastructure/database/repositories/SqliteMfaRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";
import { OtplibTotpService } from "./infrastructure/security/OtplibTotpService";

// infrastructure
import { SqliteUnitOfWork } from "./infrastructure/database/SqliteUnitOfWork";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";
import { RoomService } from "./application/services/game/RoomService";
import { ConnectionManager } from "./application/services/game/ConnectionManager";
import { GameStartService } from "./application/services/game/GameStartService";

import { StartMfaSetup } from "./application/usecases/auth/StartMfaSetup";
import { VerifyMfaSetup } from "./application/usecases/auth/VerifyMfaSetup";
import { VerifyMfaAndIssueToken } from "./application/usecases/auth/VerifyMfaAndIssueToken";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { MatchController } from "./presentation/controllers/MatchController";
import { TournamentController } from "./presentation/controllers/TournamentController";
import { MfaController } from "./presentation/controllers/MfaController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";
import { createMatchRoutes } from "./presentation/routes/MatchRoutes";
import { createMfaRoutes } from "./presentation/routes/MfaRoutes";

import logger from "./infrastructure/logging/logging";

import Database from "better-sqlite3";
import { AuthController } from "./presentation/controllers/AuthController";
const dbpath = process.env.BE_DB_PATH;

async function main() {
	logger.info("Starting server...");

	// DB接続・リポジトリ
	const db = new Database(dbpath);
	const userRepository = new SqliteUserRepository(db);
	const roomRepository = new SqliteRoomRepository(db);
	const matchRepository = new SqliteMatchRepository(db);
	const sessionRepository = new SqliteSessionRepository(db);
	const mfaRepository = new SqliteMfaRepository(db);
	const uow = new SqliteUnitOfWork(db);
	const totp = new OtplibTotpService([1, 1]);

	// ユーザ、ルーム管理
	const connectionManager = new ConnectionManager();

	// ユースケースとサービスのインスタンス化
	const authService = new AuthService(userRepository, sessionRepository, {
		google: new GoogleAuthProvider(),
	});
	const roomService = new RoomService(uow, roomRepository, connectionManager);
	const gameStartService = new GameStartService(uow, roomRepository, matchRepository);
	const startMfaSetup = new StartMfaSetup(mfaRepository, "Pong");
	const verifyMfaSetup = new VerifyMfaSetup(mfaRepository, uow, totp);

	// コントローラーとルート登録
	const findOrCreateUser = new FindOrCreateUser(userRepository);
	const userController = new UserController(authService, findOrCreateUser);
	const authController = new AuthController(sessionRepository);
	const matchController = new MatchController(roomService, gameStartService, userRepository);
	const tournamentController = new TournamentController(
		roomService,
		gameStartService,
		userRepository
	);

	// Fastifyサーバー立ち上げ
	const server = createServer((fastify) => {});
	const verifyMfaAndIssueToken = new VerifyMfaAndIssueToken(mfaRepository, totp, 300);
	const mfaController = new MfaController(startMfaSetup, verifyMfaSetup, verifyMfaAndIssueToken);

	createUserRoutes(server, userController, authController);
	createMatchRoutes(server, matchController, tournamentController);
	createMfaRoutes(server, mfaController);

	// WebSocketルート登録
	const { createWebSocketRoutes } = require("./application/ws/wsPlugin");
	const wsPlugin = createWebSocketRoutes(server);
	server.register(wsPlugin);
	// サーバー起動
	try {
		await server.listen({ port: 3100, host: "0.0.0.0" });

		authService.initializeJwt(server.jwt);

		// 本来ルート登録だけここ
		// AuthService生成
		console.log("server.jwt is", server.jwt);
		logger.info(
			"Server is running on http://localhost:8080/api(dev, prod) http://localhost:3100/api(dev)"
		);
	} catch (error) {
		console.error("Error starting server:", error);
	}
	// server.log.info(`[diag] hasDecorator(jwt)=${Boolean(server.hasDecorator?.('jwt'))}`);
	// server.log.info(`[diag] typeof server.jwt?.sign = ${typeof (server as any).jwt?.sign}`);
	// server.log.info(`[diag] plugins:\n${server.printPlugins()}`);
	// server.log.info(`[diag] server.server.listening=${server.server.listening}`);
}

main();

// async function main() {
// 	logger.info("Starting server...");

// 	// DB接続・リポジトリ
// 	const db = new Database(dbpath);
// 	const userRepository = new SqliteUserRepository(db);
// 	const roomRepository = new SqliteRoomRepository(db);
// 	const matchRepository = new SqliteMatchRepository(db);
// 	const sessionRepository = new SqliteSessionRepository(db);
// 	const mfaRepository = new SqliteMfaRepository(db);
// 	const uow = new SqliteUnitOfWork(db);
// 	const totp = new OtplibTotpService([1, 1]);

// 	// ユーザ、ルーム管理
// 	const connectionManager = new ConnectionManager();

// 	// ユースケースとサービスのインスタンス化
// 	const authService = new AuthService(userRepository, sessionRepository, {
// 		google: new GoogleAuthProvider(),
// 	});
// 	const roomService = new RoomService(uow, roomRepository, connectionManager);
// 	const gameStartService = new GameStartService(uow, roomRepository, matchRepository);
// 	const mfaSetupService = new MfaSetupService(mfaRepository);
// 	const startMfaSetup = new StartMfaSetup(mfaRepository, "Pong");
// 	const verifyMfaSetup = new VerifyMfaSetup(mfaRepository, uow, totp);
// 	const totpService = new OtplibTotpService(1);

// 	コントローラーとルート登録
// 	const findOrCreateUser = new FindOrCreateUser(userRepository);
// 	const userController = new UserController(authService, findOrCreateUser);
// 	const authController = new AuthController(sessionRepository);
// 	const matchController = new MatchController(roomService, gameStartService, userRepository);
// 	const tournamentController = new TournamentController(
// 		roomService,
// 		gameStartService,
// 		userRepository
// 	);

// 	// Fastifyサーバー立ち上げ
// 	const server = createServer((fastify) => {});
// 	const verifyMfaAndIssueToken = new VerifyMfaAndIssueToken(mfaRepository, server.jwt, totpService, 300)
// 	const mfaController = new MfaController(startMfaSetup, verifyMfaSetup, verifyMfaAndIssueToken);

// 	createUserRoutes(server, userController, authController);
// 	createMatchRoutes(server, matchController, tournamentController);
// 	createMfaRoutes(server, mfaController);

// 	// WebSocketルート登録
// 	const { createWebSocketRoutes } = require("./application/ws/wsPlugin");
// 	const wsPlugin = createWebSocketRoutes(server);
// 	server.register(wsPlugin);
// 	// サーバー起動
// 	try {
// 		await server.listen({ port: 3100, host: "0.0.0.0" });

// 		authService.initializeJwt(server.jwt);

// 		// 本来ルート登録だけここ
// 		// AuthService生成
// 		console.log("server.jwt is", server.jwt);
// 		logger.info(
// 			"Server is running on http://localhost:8080/api(dev, prod) http://localhost:3100/api(dev)"
// 		);
// 	} catch (error) {
// 		console.error("Error starting server:", error);
// 	}
// }

// main();
