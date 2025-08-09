import { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController";
import { AuthController } from "../controllers/AuthController"


export function createUserRoutes(fastify: FastifyInstance, userController: UserController, authController: AuthController) {
    console.log("Creating user routes...");
    fastify.post(
        "/auth/google",
        userController.handleFindOrCreateUser.bind(userController)
    );
    fastify.post(
        "/api/auth/refresh",
        authController.handleRefresh.bind(authController)
    );
    fastify.post(
        "/api/auth/logout",
        authController.handleLogout.bind(authController)
    );

    // テスト用です！
    fastify.get(
        "/api/auth/me",
        authController.getMe.bind(authController)
    );
}
