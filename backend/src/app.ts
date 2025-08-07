// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { SqliteSessionRepository } from "./infrastructure/database/repositories/SqliteSessionRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";

import Database from "better-sqlite3";
import { AuthController } from "./presentation/controllers/AuthController";
const dbpath = process.env.BE_DB_PATH;

async function main() {
    console.log("\nStarting server...");

    // DB接続・リポジトリ
    const db = new Database(dbpath);
    const userRepository = new SqliteUserRepository(db);
    const sessionRepository = new SqliteSessionRepository(db);

    // Fastifyサーバー立ち上げ
    const server = createServer((fastify) => {

    })

    const authService = new AuthService(
        userRepository,
        sessionRepository,
        { google: new GoogleAuthProvider() },
    );

    // コントローラーとルート登録
    const findOrCreateUser = new FindOrCreateUser(userRepository);
    const userController = new UserController(authService, findOrCreateUser);
    const authController = new AuthController(sessionRepository)
    createUserRoutes(server, userController, authController);


    // サーバー起動
    try {
        await server.listen({ port: 3100, host: "0.0.0.0" });

        authService.initializeJwt(server.jwt);

        // 本来ルート登録だけここ
        // AuthService生成
        console.log("server.jwt is", server.jwt);
        console.log("Server is running on http://localhost:8080/api(dev, prod) http://localhost:3100/api(dev)");
    } catch (error) {
        console.error("Error starting server:", error);
    }
}

main();
