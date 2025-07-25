// import { FastifyInstance } from 'fastify';
// import { OAuth2Client } from 'google-auth-library';
// import Database from 'better-sqlite3';

// const CLIENT_ID = process.env.GOOGLE_CLIENT_ID as string;

// const client = new OAuth2Client(CLIENT_ID);

// const db = new Database("./db/data/test.db");

// export default async function authRoutes(fastify: FastifyInstance) {
//   // JWTの受取・Googleの署名検証・subがDBにいるか確認するエンドポイント
//   fastify.post('/auth/google', async (request, reply) => {
//     const { token } = request.body as { token?: string };

//     console.log("google oauth");

//     if (!token) {
//       return reply.status(400).send({ error: 'No token provided' });
//     }
//     // googleでの認証
//     try {
//       const ticket = await client.verifyIdToken({
//         idToken: token,
//         audience: CLIENT_ID,
//       });

//       const payload = ticket.getPayload();

//       if (!payload) {
//         throw new Error('Invalid payload');
//       }
//     //   中身の取得
//       console.log('Google Payload:', payload);

//       const googleId = payload.sub;

//       // DB検索
//       const user_name = findOrCreateUserByGoogleId(googleId);
//       reply.send({ user_name: user_name })
//     } catch (err) {
//       console.error('Token verification error', err);
//       reply.status(401).send({ error: 'Invalid token' });
//     }
//   });
// }

// function findOrCreateUserByGoogleId(googleID: string): string | null {
//   // まず user_auth で検索
//   const stmt = db.prepare(
//     `SELECT u.user_id, u.name
//      FROM user_auth ua
//      JOIN users u ON ua.user_id = u.user_id
//      WHERE ua.identifier = ?`
//   );
//   const row = stmt.get(googleID) as { user_id: number, name: string } | undefined;

//   if (row) {
//     // ユーザーが見つかった場合
//     return row.user_id.toString();
//   } else {
//     // 見つからない場合は新規作成
//     const insertUserStmt = db.prepare(`INSERT INTO users (name) VALUES (NULL)`);
//     const info = insertUserStmt.run();
//     const newUserId = info.lastInsertRowid;

//     const insertAuthStmt = db.prepare(
//       `INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
//        VALUES (?, 'google', ?, '')`
//     );
//     insertAuthStmt.run(newUserId, googleID);
//     return null;
//   }
// }



// // DBにニックネームを新規登録するエンドポイント
// //   fastify.post('/auth/register-nickname', async (request, reply) => {
// //     const { googleID, nickname } = request.body as { googleID?: string, nickname?: string};

// //     if (!googleID || !nickname) {
// //       return reply.status(400).send({ error: 'Missing googleID or nickname' });
// //     }
// //     try {
// //       await insertUser(googleID, nickname);
// //       reply.send({ success: true });
// //     } catch (err) {
// //       console.error('DB insert error', err);
// //       reply.status(500).send({ error: 'Failed to register nickname' });
// //     }
// //   });

// // // DBへの新規登録
// // async function insertUser(googleID:string, nickname:string): Promise<void> {
// //   return new Promise((resolve, reject) => {
// //     db.run(
// //       "INSERT INTO users (user_id, name) VALUES (?, ?)",
// //       [googleID, nickname],
// //       (err) => {
// //         if (err) {
// //           reject(err)
// //         } else {
// //           resolve();
// //         }
// //       }
// //     );
// //   });
// // }
