import { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController";
import { AuthController } from "../controllers/AuthController";
import { requireMfa } from "../middlewares/requireMfa";
type ChangeNicknameRoute = {
	Body: { nickname: string };
};

export function createUserRoutes(
	fastify: FastifyInstance,
	userController: UserController,
	authController: AuthController
) {
	console.log("Creating user routes...");
	// const auth = { preHandler: [fastify.authenticate] };

	fastify.post("/api/auth/google", userController.handleFindOrCreateUser.bind(userController));
	fastify.post("/api/auth/refresh", authController.handleRefresh.bind(authController));
	fastify.post("/api/auth/logout", authController.handleLogout.bind(authController));
	fastify.patch<ChangeNicknameRoute>(
		"/api/users/me/nickname",
		{ preHandler: [fastify.authenticate, requireMfa("nickname_change")] },
		userController.handleChangeNickname.bind(userController)
	);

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

	// 認証済みユーザーの情報取得
	fastify.get(
		"/api/users/me",
		{ preHandler: [fastify.authenticate] },
		userController.handleGetCurrentUser.bind(userController)
	);
}
