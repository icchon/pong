import fastify, {
	FastifyInstance,
	FastifyRequest,
	FastifyReply,
} from "fastify";
import sqlite3 from "sqlite3";
import authRoutes from "./routes/oauth/googleauth";

const app: FastifyInstance = fastify();

app.register(require("@fastify/cors"), {
	origin: true,
	methods: ['POST', 'OPTIONS']
});

app.register(authRoutes);

const db = new sqlite3.Database("../db/data/test.db", (err: Error | null) => {
	if (err) {
		console.error("データベース接続エラー:", err.message);
	} else {
		console.log("SQLiteデータベースに接続しました");
	}
});

interface User {
	id: number;
	name: string;
}

interface ApiResponse<T> {
	users?: T;
	message?: string;
}

app.get(
	"/",
	async (
		_request: FastifyRequest,
		_reply: FastifyReply,
	): Promise<{ message: string }> => {
		return { message: "Hello API" };
	},
);

app.get(
	"/users",
	async (
		_request: FastifyRequest,
		_reply: FastifyReply,
	): Promise<ApiResponse<User[]>> => {
		return new Promise((resolve, reject) => {
			db.all("SELECT * FROM user", (err: Error | null, rows: User[]) => {
				if (err) {
					reject(err);
				} else {
					resolve({ users: rows });
				}
			});
		});
	},
);

const start = async (): Promise<void> => {
	try {
		await app.listen({ port: 3100, host: "0.0.0.0" });
		console.log("Server listening on http://0.0.0.0:3100");
	} catch (err) {
		app.log.error(err);
		process.exit(1);
	}
};

start();
