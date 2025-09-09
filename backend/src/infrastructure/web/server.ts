import type { JWT } from "@fastify/jwt";
import "fastify";
import { WsController } from "../../application/ws/wsController";
import { WsService } from "../../application/ws/wsService";
import { GameManager } from "../../application/services/game/GameManager";
import { RoomService } from "../../application/services/game/RoomService";

declare module "fastify" {
	interface FastifyInstance {
		jwt: JWT;
		authenticate: (request: any, reply: any) => Promise<void>;
		wsController: WsController;
		wsService: WsService;
		gameManager: GameManager;
		roomService: RoomService;
	}
}

import fastify, { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import jwt from "@fastify/jwt";
import websocket from "@fastify/websocket";

import fastifyCookie from "@fastify/cookie";

type RegisterRoutesCallback = (fastify: FastifyInstance) => void;

export function createServer(registerRoutes: RegisterRoutesCallback): FastifyInstance {
	const server: FastifyInstance = fastify({ logger: true });
	console.log("Creating Fastify server...");
	// JWTプラグイン登録
	server.register(jwt, {
		secret: "supersecret",
		// secret: process.env.JWT_SECRET as string,
		sign: {
			expiresIn: "1d",
		},
	});
	// CORS
	server.register(require("@fastify/cors"), {
		origin: "*", // CORS設定
		method: ["GET", "POST"],
	});
	//Websocket登録
	server.register(websocket);

	// cookie(httpOnly)
	server.register(fastifyCookie, {
		secret: "cookiesecret",
		// secret: process.env.COOKIE_SECRET,
		parseOptions: {
			httpOnly: true,
			secure: true,
			sameSite: "strict",
			path: "/",
		},
	});

	// request.jwtVerify用の認証デコレータ、リクエストごとにトークン検証
	server.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
		if (process.env.DISABLE_AUTH === "true") {
			console.log("skip auth decorator for test");
			return;
		}
		try {
			// Try to verify from Authorization header or cookie first
			await request.jwtVerify();
		} catch (err) {
			// If not found in header/cookie, try from query parameter
			const token = (request.query as { token?: string }).token;
			if (token) {
				try {
					request.user = request.server.jwt.verify(token);
					return;
				} catch (queryErr) {
					console.error("JWT verification from query failed:", queryErr);
				}
			}
			// If still not authenticated, send 401
			reply.send(err);
		}
	});
	registerRoutes(server);
	return server;
}
