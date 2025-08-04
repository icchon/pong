
import type { JWT } from '@fastify/jwt'
import "fastify";

declare module "fastify" {
    interface FastifyInstance {
        jwt: JWT;
        authenticate: (request: any, reply: any) => Promise<void>;
    }
}

import fastify, { FastifyInstance } from "fastify";
import jwt from "@fastify/jwt";
import websocket from "@fastify/websocket";
import wsPlugin from "../ws/wsPlugin";

type RegisterRoutesCallback = (fastify: FastifyInstance) => void;

export function createServer(registerRoutes: RegisterRoutesCallback): FastifyInstance {
    const server: FastifyInstance = fastify();
    console.log("Creating Fastify server...");
    // CORS
    server.register(require("@fastify/cors"), {
        origin: "*", // CORS設定
        method: ["GET", "POST"],
    });
    // JWTプラグイン登録
    server.register(jwt, {
        secret: 'supersecret',
        // secret: process.env.JWT_SECRET as string,
        sign: {
            expiresIn: "1d",
        },
    });
    //Websocket登録
    server.register(websocket);
    server.register(wsPlugin);

    // request.jwtVerify用の認証デコレータ
    server.decorate(
        "authenticate",
        async (request: any, reply: any) => {
            try {
                await request.jwtVerify();
            } catch (err) {
                reply.send(err);
            }
        }
    );
    registerRoutes(server);
    return server;
}