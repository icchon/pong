// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";

import { FastifyInstance } from "fastify";

async function main() {
    console.log("\nStarting server...");
    const userRepository = new SqliteUserRepository();

    const findOrCreateUser = new FindOrCreateUser(userRepository);

    const authService = new AuthService(
        userRepository,
        {
            google: new GoogleAuthProvider(),
        },
    );

    const userController = new UserController(authService, findOrCreateUser);

    const server = createServer((fastify: FastifyInstance) => {
        createUserRoutes(fastify, userController);
        console.log("User routes created");
    });

    try {
        await server.listen({ port: 3100, host: "0.0.0.0" });
        console.log("Server is running on http://localhost:3100");
    } catch (error) {
        console.error("Error starting server:", error);
    }
}

main();
