import { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController";
import { AuthController } from "../controllers/AuthController";

export function createUserRoutes(
	fastify: FastifyInstance,
	userController: UserController,
	authController: AuthController
) {
	console.log("Creating user routes...");
	fastify.post("/api/auth/google", userController.handleFindOrCreateUser.bind(userController));
	fastify.post("/api/auth/refresh", authController.handleRefresh.bind(authController));
	fastify.post("/api/auth/logout", authController.handleLogout.bind(authController));

	// ユーザのレーティング情報の取得
	fastify.get("/api/users/:userId/stats", userController.handleGetUserStats.bind(userController));

	// ユーザのマッチ履歴の取得
	fastify.get(
		"/api/users/:userId/matches",
		userController.handleGetUserMatchHistory.bind(userController)
	);

	// テスト用です！
	fastify.get(
		"/api/auth/me",
		{ preHandler: [fastify.authenticate] },
		authController.getMe.bind(authController)
	);
}
