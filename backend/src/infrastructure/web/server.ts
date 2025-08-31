import type { JWT } from "@fastify/jwt";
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
import wsPlugin from "../../application/ws/wsPlugin";
import fastifyCookie from "@fastify/cookie";
import { 
	httpRequestsTotal, 
	httpRequestDuration, 
	getMetrics,
	register
} from "../monitoring/prometheus";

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
		secret: "supersecret",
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
		secret: "cookiesecret",
		// secret: process.env.COOKIE_SECRET,
		parseOptions: {
			httpOnly: true,
			secure: true,
			sameSite: "strict",
			path: "/",
		},
	});

	// Prometheusメトリクスエンドポイント
	server.get('/metrics', async (request: FastifyRequest, reply: FastifyReply) => {
		try {
			const metrics = await getMetrics();
			reply.header('Content-Type', register.contentType);
			return metrics;
		} catch (error) {
			reply.status(500).send({ error: 'Failed to get metrics' });
		}
	});

	// メトリクス収集ミドルウェア
	server.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
		// リクエスト開始時刻を記録
		(request as any).startTime = Date.now();
	});

	server.addHook('onResponse', async (request: FastifyRequest, reply: FastifyReply) => {
		const duration = (Date.now() - (request as any).startTime) / 1000; // 秒単位
		const method = request.method;
		const route = (request as any).routerPath || request.url;
		const statusCode = reply.statusCode;

		// HTTPリクエスト数をカウント
		httpRequestsTotal.inc({ method, route, status_code: statusCode.toString() });

		// HTTPリクエスト処理時間を記録
		httpRequestDuration.observe({ method, route }, duration);
	});

	// request.jwtVerify用の認証デコレータ、リクエストごとにトークン検証
	server.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
		if (process.env.DISABLE_AUTH === "true") {
			console.log("skip auth decorator for test");
			return;
		}
		try {
			await request.jwtVerify();
		} catch (err) {
			// fastify-jwtが自動で401を返す
			reply.send(err);
		}
	});
	
	registerRoutes(server);
	return server;
}
