import { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { Database } from "sqlite3";

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID as string;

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
      const user_name = await find_createUserByGoogleId(googleId);
      reply.send({ user_name: user_name })
    } catch (err) {
      console.error('Token verification error', err);
      reply.status(401).send({ error: 'Invalid token' });
    }
  });
}

async function find_createUserByGoogleId(googleID: string): Promise<string | null> {
  return new Promise((resolve, reject) => {
    // まず user_auth で検索
    // DB内のレコードの中身を読み込んで、そのレコードのデータを返す
    db.get(
      `SELECT u.user_id, u.name
       FROM user_auth ua
       JOIN users u ON ua.user_id = u.user_id
       WHERE ua.identifier = ?`,
      [googleID],
      (err, row: {user_id: number, name: string} | undefined) => {
        if (err) {
          return reject(err);
        }

        if (row) {
          // ユーザーが見つかった場合
          resolve(row.user_id.toString());
        } else {
          // 見つからない場合は新規作成
          db.run(
            `INSERT INTO users (name) VALUES (NULL)`,
            function (err) {
              if (err) {
                return reject(err);
              }
              const newUserId = this.lastID;
              // DBに書き込むだけでデータは返さず、INSERTした件数とlastIDだけthisにセット
              db.run(
                `INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
                 VALUES ( ?, 'google', ?, '')`,
                [newUserId, googleID],
                (err) => {
                  if (err) {
                    return reject(err);
                  }
                  resolve(null);
                }
              );
            }
          );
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
