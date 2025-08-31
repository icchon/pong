// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteMatchRepository } from "./infrastructure/database/repositories/SqliteMatchRepository";
import { SqliteRoomRepository } from "./infrastructure/database/repositories/SqliteRoomRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteMfaRepository } from "./infrastructure/database/repositories/SqliteMfaRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";

// infrastructure
import { SqliteUnitOfWork } from "./infrastructure/database/SqliteUnitOfWork";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";
import { RoomService } from "./application/services/game/RoomService";
import { ConnectionManager } from "./application/services/game/ConnectionManager";
import { GameStartService } from "./application/services/game/GameStartService";
import { MfaSetupService } from "./application/services/auth/MfaSetupService";
import { WsService } from "./application/ws/wsService";
import { createWebSocketPlugin } from "./application/ws/wsPlugin";
import { GameManager } from "./application/services/game/GameManager";
import { GameHandler } from "./application/ws/GameHandler";
import { WsController } from "./application/ws/wsController";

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

	// ユーザ、ルーム管理
	const connectionManager = new ConnectionManager();
	const wsService = new WsService();
	const gameManager = new GameManager(connectionManager, userRepository, wsService);
	const wsController = new WsController();

	// ユースケースとサービスのインスタンス化
	const authService = new AuthService(userRepository, sessionRepository, {
		google: new GoogleAuthProvider(),
	});
	const roomService = new RoomService(uow, roomRepository);
	const gameStartService = new GameStartService(uow, roomRepository, matchRepository, gameManager);
	const mfaSetupService = new MfaSetupService(mfaRepository);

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
	const mfaController = new MfaController(mfaSetupService);

	// WebSocketハンドラ登録
	const gameHandler = new GameHandler(gameManager, connectionManager);
	wsController.registerHandler("game", gameHandler);

	// Fastifyサーバー立ち上げ
	const server = createServer((fastify) => {});
	createUserRoutes(server, userController, authController);
	createMatchRoutes(server, matchController, tournamentController);
	createMfaRoutes(server, mfaController);

	const wsPlugin = createWebSocketPlugin(wsService, connectionManager, wsController);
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
}

main();