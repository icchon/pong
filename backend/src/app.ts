// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteMatchRepository } from "./infrastructure/database/repositories/SqliteMatchRepository";
import { SqliteRoomRepository } from "./infrastructure/database/repositories/SqliteRoomRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteMfaRepository } from "./infrastructure/database/repositories/SqliteMfaRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";
import { SqliteUserGameStatsRepository } from "./infrastructure/database/repositories/SqliteUserGameStatsRepository";
import { SqliteRatingHistoryRepository } from "./infrastructure/database/repositories/SqliteRatingHistoryRepository";
import { OtplibTotpService } from "./infrastructure/security/OtplibTotpService";

// infrastructure
import { SqliteUnitOfWork } from "./infrastructure/database/SqliteUnitOfWork";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";
import { RoomService } from "./application/services/game/RoomService";
import { GameStartService } from "./application/services/game/GameStartService";
import { MfaSetupService } from "./application/services/auth/MfaSetupService";
import { UserStats } from "./application/usecases/user/GetUserStats";
import { UserMatchHistory } from "./application/usecases/user/GetUserMatchHitory";
import { RoomHandler } from "./application/ws/handlers/RoomHandler";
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
	const userGameStatsRepository = new SqliteUserGameStatsRepository(db);
	const ratingHistoryRepository = new SqliteRatingHistoryRepository(db);
	const uow = new SqliteUnitOfWork(db);
	const totp = new OtplibTotpService([1, 1]);

	// ユースケースとサービスのインスタンス化
	const authService = new AuthService(userRepository, sessionRepository, {
		google: new GoogleAuthProvider(),
	});
	const roomService = new RoomService(uow, roomRepository);
	const gameStartService = new GameStartService(uow, roomRepository, matchRepository);
	const mfaSetupService = new MfaSetupService(mfaRepository);
	const userStats = new UserStats(
		userGameStatsRepository,
		ratingHistoryRepository,
		userRepository
	);
	const userMatchHistory = new UserMatchHistory(matchRepository, userRepository);
	const startMfaSetup = new StartMfaSetup(mfaRepository, "Pong");
	const verifyMfaSetup = new VerifyMfaSetup(mfaRepository, uow, totp);

	// コントローラーとルート登録
	const findOrCreateUser = new FindOrCreateUser(userRepository);
	const userController = new UserController(
		authService,
		findOrCreateUser,
		userStats,
		userMatchHistory
	);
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

	// WebSocket handlers
	const roomHandler = new RoomHandler();

	// WebSocketルート登録
	const { createWebSocketRoutes } = require("./application/ws/wsPlugin");
	const { wsController } = require("./application/ws/wsController");
	wsController.registerHandler("room", roomHandler);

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
}

main();
