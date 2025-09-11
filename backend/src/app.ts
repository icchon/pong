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
import { TournamentProgressService } from "./application/services/tournament/TournamentProgressService";
import { StartTournament } from "./application/usecases/game/StartTournament";
import { HandleTournamentMatchResult } from "./application/usecases/game/HandleTournamentMatchResult";
import { FinishTournament } from "./application/usecases/game/FinishTournament";

// ws
import { WsService } from "./application/ws/WsService";
import { WsController } from "./application/ws/WsController";
import { createWebSocketRoutes } from "./application/ws/WsPlugin";
import { RoomHandler } from "./application/ws/handlers/RoomHandler";
import { GameHandler } from "./application/ws/handlers/GameHandler";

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

	// ユースケースとサービスのインスタンス化
	const authService = new AuthService(userRepository, sessionRepository, {
		google: new GoogleAuthProvider(),
	});
	const statsService = new StatsService(userGameStatsRepository, ratingHistoryRepository);
	
	// Tournament関連のユースケース
	const tournamentService = new TournamentService(tournamentRepository, matchRepository, userRepository);
	const startTournament = new StartTournament(tournamentRepository, tournamentService, uow);
	const finishTournament = new FinishTournament(tournamentService, uow);
	const handleTournamentMatchResult = new HandleTournamentMatchResult(matchRepository, tournamentService, finishTournament, uow);
	const tournamentProgressService = new TournamentProgressService(
		startTournament,
		handleTournamentMatchResult,
		tournamentRepository,
		matchRepository,
		userRepository,
		roomRepository
	);
	
	const gameManager = new GameManager(
		userRepository,
		wsService,
		roomRepository,
		gameSettingsRepository,
		statsService,
		matchRepository,
		tournamentProgressService,
		tournamentRepository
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

	// コントローラーとルート登録
	const userController = new UserController(
		authService,
		findOrCreateUser,
		getUserStats,
		getUserMatchHistory,
		userRepository
	);
	const authController = new AuthController(sessionRepository);
	const matchController = new MatchController(roomService, gameStartService, userRepository);
	const tournamentController = new TournamentController(
		roomService,
		gameStartService,
		userRepository
	);
	const verifyMfaAndIssueToken = new VerifyMfaAndIssueToken(mfaRepository, totp, 300);
	const mfaController = new MfaController(startMfaSetup, verifyMfaSetup, verifyMfaAndIssueToken);

	// WebSocketハンドラー登録
	const gameHandler = new GameHandler(gameManager, roomService);
	const roomHandler = new RoomHandler(roomService);
	wsController.registerHandler("game", gameHandler);
	wsController.registerHandler("room", roomHandler);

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
		userRepository
	);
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
