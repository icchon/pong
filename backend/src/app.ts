// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteMatchRepository } from "./infrastructure/database/repositories/SqliteMatchRepository";
import { SqliteRoomRepository } from "./infrastructure/database/repositories/SqliteRoomRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteMfaRepository } from "./infrastructure/database/repositories/SqliteMfaRepository";
import { SqliteGameSettingsRepository } from "./infrastructure/database/repositories/SqliteGameSettingsRepository";
import { SqliteRatingHistoryRepository } from "./infrastructure/database/repositories/SqliteRatingHistoryRepository";
import { SqliteUserGameStatsRepository } from "./infrastructure/database/repositories/SqliteUserGameStatsRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";
import { SqliteUnitOfWork } from "./infrastructure/database/SqliteUnitOfWork";
import { AuthProviderType } from "./application/services/IAuthService";
import { IAuthProvider } from "./infrastructure/externalApi/IAuthProvider";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";
import { RoomService } from "./application/services/game/RoomService";
import { GameStartService } from "./application/services/game/GameStartService";
import { MfaSetupService } from "./application/services/auth/MfaSetupService";
import { UserStats } from "./application/usecases/user/GetUserStats";
import { UserMatchHistory } from "./application/usecases/user/GetUserMatchHitory";
import { StartMfaSetup } from "./application/usecases/auth/StartMfaSetup";
import { VerifyMfaSetup } from "./application/usecases/auth/VerifyMfaSetup";
import { VerifyMfaAndIssueToken } from "./application/usecases/auth/VerifyMfaAndIssueToken";
import { OtplibTotpService } from "./infrastructure/security/OtplibTotpService";
import { StatsService } from "./domain/services/StatsService";
import { RoomHandler } from "./application/ws/handlers/RoomHandler";
import { GameHandler } from "./application/ws/handlers/GameHandler";
import { GameManager } from "./application/services/game/GameManager";
import { WsController } from "./application/ws/wsController";
import { WsService } from "./application/ws/wsService";
import { createWebSocketRoutes } from "./application/ws/wsPlugin";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { MatchController } from "./presentation/controllers/MatchController";
import { TournamentController } from "./presentation/controllers/TournamentController";
import { MfaController } from "./presentation/controllers/MfaController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";
import { createMatchRoutes } from "./presentation/routes/MatchRoutes";
import { createMfaRoutes } from "./presentation/routes/MfaRoutes";
import { AuthController } from "./presentation/controllers/AuthController";

import logger from "./infrastructure/logging/logging";
import Database from "better-sqlite3";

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
	const gameSettingsRepository = new SqliteGameSettingsRepository(db);
	const ratingHistoryRepository = new SqliteRatingHistoryRepository(db);
	const userGameStatsRepository = new SqliteUserGameStatsRepository(db);
	const uow = new SqliteUnitOfWork(db);

	// WebSocket関連のインスタンス生成
	const wsService = new WsService();
	const wsController = new WsController();

	// ユースケースとサービスのインスタンス化
	const authService: any = new AuthService(
		userRepository,
		sessionRepository,
		{
			google: new GoogleAuthProvider(),
		},
		undefined
	);
	// インフラストラクチャサービス
	const totpService = new OtplibTotpService();

	// ドメインサービスのインスタンス化
	const statsService = new StatsService(userGameStatsRepository, ratingHistoryRepository);

	const gameManager = new GameManager(
		userRepository,
		wsService,
		roomRepository,
		gameSettingsRepository,
		statsService,
		matchRepository
	);
	const roomService = new RoomService(
		uow,
		roomRepository,
		gameSettingsRepository,
		wsService,
		gameManager,
		matchRepository
	);
	const gameStartService = new GameStartService(
		uow,
		roomRepository,
		matchRepository,
		gameManager,
		gameSettingsRepository
	);
	const mfaSetupService = new MfaSetupService(mfaRepository);

	// ユースケースのインスタンス化
	const findOrCreateUser = new FindOrCreateUser(userRepository);
	const getUserStats = new UserStats(
		userGameStatsRepository,
		ratingHistoryRepository,
		userRepository
	);
	const getUserMatchHistory = new UserMatchHistory(matchRepository, userRepository);
	const startMfaSetup = new StartMfaSetup(mfaRepository);
	const verifyMfaSetup = new VerifyMfaSetup(mfaRepository, uow, totpService);
	const verifyMfaAndIssueToken = new VerifyMfaAndIssueToken(mfaRepository, totpService, 300);

	// コントローラーとルート登録
	const userController = new UserController(
		authService,
		findOrCreateUser,
		getUserStats,
		getUserMatchHistory
	);
	const authController = new AuthController(sessionRepository, userRepository);
	const matchController = new MatchController(roomService, gameStartService, userRepository);
	const tournamentController = new TournamentController(
		roomService,
		gameStartService,
		userRepository
	);
	const mfaController = new MfaController(startMfaSetup, verifyMfaSetup, verifyMfaAndIssueToken);

	// WebSocketハンドラ登録
	const gameHandler = new GameHandler(gameManager, roomService);
	const roomHandler = new RoomHandler(roomService);
	wsController.registerHandler("game", gameHandler);
	wsController.registerHandler("room", roomHandler);

	// Fastifyサーバー立ち上げ
	const server = createServer((fastify) => {});

	// Fastifyインスタンスにサービスを登録
	server.decorate("wsController", wsController);
	server.decorate("wsService", wsService);
	server.decorate("gameManager", gameManager);
	server.decorate("roomService", roomService);
	server.decorate("userRepository", userRepository);

	createUserRoutes(server, userController, authController);
	createMatchRoutes(server, matchController, tournamentController);
	createMfaRoutes(server, mfaController);

	// WebSocketルート登録
	const wsPlugin = createWebSocketRoutes(server);
	server.register(wsPlugin);

	// サーバー起動
	try {
		await server.listen({ port: 3100, host: "0.0.0.0" });

		authService.initializeJwt(server.jwt);

		console.log("server.jwt is", server.jwt);
		logger.info(
			"Server is running on http://localhost:8080/api(dev, prod) http://localhost:3100/api(dev)"
		);
	} catch (error) {
		console.error("Error starting server:", error);
	}
}

main();
