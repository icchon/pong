import type { JWT } from "@fastify/jwt"
import "fastify";

declare module "fastify" {
    interface FastifyInstance {
        jwt: JWT;
        authenticate: (request: any, reply: any) => Promise<void>;
    }
}

import fastify, { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import jwt from "@fastify/jwt";
import websocket from "@fastify/websocket";
import wsPlugin from "../ws/wsPlugin";
import fastifyCookie from "@fastify/cookie";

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

    // cookie(httpOnly)
    server.register(fastifyCookie, {
        secret: 'cookiesecret',
        // secret: process.env.COOKIE_SECRET,
        parseOptions: {
            httpOnly: true,
            secure: true,
            sameSite: "strict",
            path: "/",
        }
    });

    // request.jwtVerify用の認証デコレータ、リクエストごとにトークン検証
    server.decorate(
        "authenticate",
        async (request: FastifyRequest, reply: FastifyReply) => {
            try {
                await request.jwtVerify();
            } catch (err) {
                // fastify-jwtが自動で401を返す
                reply.send(err);
            }
        }
    );
    // onRequest フックで/api/から始まるパスすべてにauthenticate()を実行
    server.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
        if (
            request.url === "/api/auth/refresh" ||
            request.url === "/api/auth/logout" 
        ) {
            return;
        }

        if (request.url.startsWith("/api/")) {
            await server.authenticate(request, reply);
        }
    });

    registerRoutes(server);
    return server;
}