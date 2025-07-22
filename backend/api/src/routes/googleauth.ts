import { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { Database } from "sqlite3";

const CLIENT_ID =
  '863504859834-8m56edm2hp610escrt456aij42uqpbct.apps.googleusercontent.com';

const client = new OAuth2Client(CLIENT_ID);

const db = new Database("../../db/data/test.db");

export default async function authRoutes(fastify: FastifyInstance) {
  // JWTの受取・Googleの署名検証・subがDBにいるか確認するエンドポイント
  fastify.post('/auth/google', async (request, reply) => {
    const { token } = request.body as { token?: string };

    console.log("google oauth");

    if (!token) {
      return reply.status(400).send({ error: 'No token provided' });
    }
    // googleでの認証
    try {
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: CLIENT_ID,
      });

      const payload = ticket.getPayload();

      if (!payload) {
        throw new Error('Invalid payload');
      }
    //   中身の取得
      console.log('Google Payload:', payload);

      const googleId = payload.sub;
      const name = payload.name;
      const email = payload.email;
      const picture = payload.picture;

      // DB検索コールバック関数
      const user_id = await findUserByGoogleId(googleId);
      // 同じテーブル内のuser_idでみる
      if (user_id) {
        reply.send({ user_id });
      } else {
        reply.send({ user_id });
        // user_auth tableに新しい認証
      }
    } catch (err) {
      console.error('Token verification error', err);
      reply.status(401).send({ error: 'Invalid token' });
    }
  });
}

// user_auth tableに新しい認証

INSERT INTO user_auth (column1, column2) VALUES (value1, value2)
ON CONFLICT(target_column) DO NOTHING;

// DB検索
async function findUserByGoogleId(googleID:string): Promise<{ nickname?: string } | null> {
  return new Promise((resolve, reject) => {
    db.get(
      // identifierがない場合、user_authをmerge insert sort
      "INSERT INTO user_auth (identifier, user_id) VALUES (?, ?)",
      [googleID, ]
      "ON CONFLICT(identifier) DO NOTHING",
      "SELECT user_id FROM user_auth WHERE identifier = ?",
      [googleID],
      (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row || null);
        }
      }
    );
  });
}


// DBにニックネームを新規登録するエンドポイント
//   fastify.post('/auth/register-nickname', async (request, reply) => {
//     const { googleID, nickname } = request.body as { googleID?: string, nickname?: string};

//     if (!googleID || !nickname) {
//       return reply.status(400).send({ error: 'Missing googleID or nickname' });
//     }
//     try {
//       await insertUser(googleID, nickname);
//       reply.send({ success: true });
//     } catch (err) {
//       console.error('DB insert error', err);
//       reply.status(500).send({ error: 'Failed to register nickname' });
//     }
//   });

// // DBへの新規登録
// async function insertUser(googleID:string, nickname:string): Promise<void> {
//   return new Promise((resolve, reject) => {
//     db.run(
//       "INSERT INTO users (user_id, name) VALUES (?, ?)",
//       [googleID, nickname],
//       (err) => {
//         if (err) {
//           reject(err)
//         } else {
//           resolve();
//         }
//       }
//     );
//   });
// }
