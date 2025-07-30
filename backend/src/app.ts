// infrastructure
import { createServer } from "./infrastructure/web/server";
import { SqliteUserRepository } from "./infrastructure/database/repositories/SqliteUserRepository";
import { GoogleAuthProvider } from "./infrastructure/externalApi/GoogleAuthProvider";
import { FastifyInstance } from "fastify";

// application
import { FindOrCreateUser } from "./application/usecases/user/FindOrCreateUser";
import { AuthService } from "./application/services/AuthService";

// presentation
import { UserController } from "./presentation/controllers/UserController";
import { createUserRoutes } from "./presentation/routes/UserRoutes";

const Database = require("better-sqlite3");
const dbpath = "../db/data/test.db";

async function main() {
    console.log("\nStarting server...");

    // DB接続・リポジトリ
    const db = new Database(dbpath);
    const userRepository = new SqliteUserRepository(db);

    // Fastifyサーバー立ち上げ
    const server: FastifyInstance = createServer((fastify) => {
        // 本来ルート登録だけここ
    })
    // AuthService生成
    console.log("server.jwt is", server.jwt);
    const authService = new AuthService(
        userRepository,
        { google: new GoogleAuthProvider() },
        server.jwt
    );

    // コントローラーとルート登録
    const findOrCreateUser = new FindOrCreateUser(userRepository);
    const userController = new UserController(authService, findOrCreateUser);
    createUserRoutes(server, userController);
    // const server = createServer((fastify: FastifyInstance) => {
    //     createUserRoutes(fastify, userController);
    //     console.log("User routes created");
    // });

    // サーバー起動
    try {
        await server.listen({ port: 3100, host: "0.0.0.0" });
        console.log("Server is running on http://localhost:3100");
    } catch (error) {
        console.error("Error starting server:", error);
    }
}

main();
