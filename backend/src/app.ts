// infrastructure
import { VaultClient } from "./infrastructure/vault/VaultClient";
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteMatchRepository } from "./infrastructure/database/repositories/SqliteMatchRepository";
import { SqliteRoomRepository } from "./infrastructure/database/repositories/SqliteRoomRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { SqliteMfaRepository } from "./infrastructure/database/repositories/SqliteMfaRepository";
import { SqliteGameSettingsRepository } from "./infrastructure/database/repositories/SqliteGameSettingsRepository";
import { SqliteRatingHistoryRepository } from "./infrastructure/database/repositories/SqliteRatingHistoryRepository";
import { SqliteUserGameStatsRepository } from "./infrastructure/database/repositories/SqliteUserGameStatsRepository";
import { SqliteTournamentRepository } from "./infrastructure/database/repositories/SqliteTournamentRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";
import { OtplibTotpService } from "./infrastructure/security/OtplibTotpService";
import { SqliteUnitOfWork } from "./infrastructure/database/SqliteUnitOfWork";
import { IAuthProvider } from "./infrastructure/externalApi/IAuthProvider";
import logger from "./infrastructure/logging/logging";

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
import { StatsService } from "./domain/services/StatsService";
import { TournamentService } from "./domain/services/TournamentService";
import { GameManager } from "./application/services/game/GameManager";
import { TournamentGameManager } from "./application/services/game/TournamentGameManager";

// ws
import { WsService } from "./application/ws/WsService";
import { WsController } from "./application/ws/WsController";
import { createWebSocketRoutes } from "./application/ws/WsPlugin";
import { RoomHandler } from "./application/ws/handlers/RoomHandler";
import { DuelHandler } from "./application/ws/handlers/DuelHandler";
import { TournamentHandler } from "./application/ws/handlers/TournamentHandler";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { MatchController } from "./presentation/controllers/MatchController";
import { TournamentController } from "./presentation/controllers/TournamentController";
import { MfaController } from "./presentation/controllers/MfaController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";
import { createMatchRoutes } from "./presentation/routes/MatchRoutes";
import { createMfaRoutes } from "./presentation/routes/MfaRoutes";
import { AuthController } from "./presentation/controllers/AuthController";

import Database from "better-sqlite3";
import { UpdateUserUseCase } from "./application/usecases/user/UpdateUser";
import { GetUserUseCase } from "./application/usecases/user/GetUser";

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
	const tournamentRepository = new SqliteTournamentRepository(db);
	const uow = new SqliteUnitOfWork(db);

	const totp = new OtplibTotpService([1, 1]);

	// WebSocket関連のインスタンス生成
	const wsService = new WsService();
	const wsController = new WsController();

	// VaultClientをインスタンス化
	const vaultClient = new VaultClient();
	const googleAuthProvider = new GoogleAuthProvider(vaultClient); // GoogleAuthProviderに注入

	// ユースケースとサービスのインスタンス化
	const authService = new AuthService(userRepository, sessionRepository, {
		google: googleAuthProvider,
	});
	const statsService = new StatsService(userGameStatsRepository, ratingHistoryRepository);
	const tournamentService = new TournamentService(
		tournamentRepository,
		matchRepository,
		userRepository
	);
	const gameManager = new GameManager(
		userRepository,
		wsService,
		roomRepository,
		gameSettingsRepository,
		statsService,
		matchRepository
	);
	const tournamentGameManager = new TournamentGameManager(
		tournamentService,
		tournamentRepository,
		matchRepository,
		userRepository,
		roomRepository,
		gameSettingsRepository,
		wsService,
		statsService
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
	const startMfaSetup = new StartMfaSetup(mfaRepository, "Pong");
	const verifyMfaSetup = new VerifyMfaSetup(mfaRepository, uow, totp);
	const findOrCreateUser = new FindOrCreateUser(userRepository);
	const getUserStats = new UserStats(
		userGameStatsRepository,
		ratingHistoryRepository,
		userRepository
	);
	const getUserMatchHistory = new UserMatchHistory(matchRepository, userRepository);
	const updateUserUseCase = new UpdateUserUseCase(userRepository);
	const getUserUseCase = new GetUserUseCase(userRepository);

	// コントローラーとルート登録
	const userController = new UserController(
		authService,
		findOrCreateUser,
		getUserStats,
		getUserMatchHistory,
		userRepository,
		updateUserUseCase,
		getUserUseCase
	);
	const authController = new AuthController(sessionRepository);
	const matchController = new MatchController(roomService, gameStartService, userRepository);
	const tournamentController = new TournamentController(
		roomService,
		gameStartService,
		tournamentGameManager,
		userRepository
	);
	const verifyMfaAndIssueToken = new VerifyMfaAndIssueToken(mfaRepository, totp, 300);
	const mfaController = new MfaController(startMfaSetup, verifyMfaSetup, verifyMfaAndIssueToken);

	// RoomServiceにTournamentGameManagerを設定（循環依存回避のため）
	roomService.setTournamentGameManager(tournamentGameManager);

	// WebSocketハンドラー登録 - 美しい構造: Abstract GameHandler pattern
	const duelHandler = new DuelHandler(gameManager, roomService);
	const roomHandler = new RoomHandler(roomService);
	const tournamentHandler = new TournamentHandler(tournamentGameManager);

	wsController.registerHandler("duel", duelHandler);
	wsController.registerHandler("room", roomHandler);
	wsController.registerHandler("tournament", tournamentHandler);
	wsController.setTournamentGameManager(tournamentGameManager);

	// Fastifyサーバー立ち上げ
	const server = createServer((fastify) => {});

	// RestAPIルート登録
	createUserRoutes(server, userController, authController);
	createMatchRoutes(server, matchController, tournamentController);
	createMfaRoutes(server, mfaController);

	// WebSocketルート登録
	const wsPlugin = createWebSocketRoutes(
		server,
		wsController,
		wsService,
		gameManager,
		roomService,
		userRepository,
		tournamentGameManager
	);
	server.register(wsPlugin);

	// サーバー起動
	try {
		await server.listen({ port: 3100, host: "0.0.0.0" });

		authService.initializeJwt(server.jwt);

		// 本来ルート登録だけここ
		// AuthService生成
		logger.debug("Server JWT initialized", { hasJWT: !!server.jwt });
		logger.info(
			"Server is running on http://localhost:8080/api(dev, prod) http://localhost:3100/api(dev)"
		);
	} catch (error) {
		logger.error("Server startup failed", {
			error: error instanceof Error ? error.message : error,
		});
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
