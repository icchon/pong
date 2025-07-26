import { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController";

export function createUserRoutes(fastify: FastifyInstance, userController: UserController) {
    console.log("Creating user routes...");
    fastify.post(
        "/auth/google",
        userController.handleFindOrCreateUser.bind(userController)
    );
}