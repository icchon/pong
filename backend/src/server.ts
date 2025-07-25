// import fastify, {
// 	FastifyInstance,
// 	FastifyRequest,
// 	FastifyReply,
// } from "fastify";
// import Database from "better-sqlite3";
// import authRoutes from "./googleauth";

// const app: FastifyInstance = fastify();

// app.register(require("@fastify/cors"), {
// 	origin: true,
// 	methods: ['POST', 'OPTIONS']
// });

// app.register(authRoutes);

// const db = new Database("./db/data/test.db");
// console.log("SQLiteデータベースに接続しました");

// interface User {
// 	id: number;
// 	name: string;
// }

// interface ApiResponse<T> {
// 	users?: T;
// 	message?: string;
// }

// app.get(
// 	"/",
// 	async (
// 		_request: FastifyRequest,
// 		_reply: FastifyReply,
// 	): Promise<{ message: string }> => {
// 		return { message: "Hello API" };
// 	},
// );

// app.get(
// 	"/users",
// 	async (
// 		_request: FastifyRequest,
// 		_reply: FastifyReply,
// 	): Promise<ApiResponse<User[]>> => {
// 		try {
// 			const stmt = db.prepare("SELECT * FROM user");
// 			const rows = stmt.all() as User[];
// 			return { users: rows };
// 		} catch (err: any) {
// 			console.error("データベースクエリエラー:", err.message);
// 			return _reply.status(500).send({ message: "Internal Server Error" });
// 		}
// 	},
// );

// const start = async (): Promise<void> => {
// 	try {
// 		await app.listen({ port: 3100, host: "0.0.0.0" });
// 		console.log("Server listening on http://0.0.0.0:3100");
// 	} catch (err) {
// 		app.log.error(err);
// 		process.exit(1);
// 	}
// };

// start();
