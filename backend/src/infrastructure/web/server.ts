import fastify, { FastifyInstance } from "fastify";

type RegisterRoutesCallback = (fastify: FastifyInstance) => void;

export function createServer(registerRoutes: RegisterRoutesCallback): FastifyInstance {
    const server: FastifyInstance = fastify();
    console.log("Creating Fastify server...");
    server.register(require("@fastify/cors"), {
        origin: "*", // CORS設定
        method: ["GET", "POST"],
    });
    registerRoutes(server);
    return server;
}