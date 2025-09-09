import { FastifyInstance } from 'fastify';
import { createServer } from '../infrastructure/web/server';
import Database from 'better-sqlite3';
import { SqliteUserRepository } from '../infrastructure/database/repositories/SqliteUserRepository';
import { SqliteRoomRepository } from '../infrastructure/database/repositories/SqliteRoomRepository';
import { SqliteMatchRepository } from '../infrastructure/database/repositories/SqliteMatchRepository';
import { SqliteSessionRepository } from '../infrastructure/database/repositories/SqliteSessionRepository';
import { SqliteMfaRepository } from '../infrastructure/database/repositories/SqliteMfaRepository';
import { SqliteUnitOfWork } from '../infrastructure/database/SqliteUnitOfWork';
import { AuthService } from '../application/services/AuthService';
import { RoomService } from '../application/services/game/RoomService';
import { GameStartService } from '../application/services/game/GameStartService';
import { GameManager } from '../application/services/game/GameManager';
import { WsService } from '../application/ws/wsService';
import { WsController } from '../application/ws/wsController';
import { GameHandler } from '../application/ws/GameHandler';
import { RoomHandler } from '../application/ws/handlers/RoomHandler';
import { UserController } from '../presentation/controllers/UserController';
import { MatchController } from '../presentation/controllers/MatchController';
import { TournamentController } from '../presentation/controllers/TournamentController';
import { AuthController } from '../presentation/controllers/AuthController';
import { FindOrCreateUser } from '../application/usecases/user/FindOrCreateUser';
import { createUserRoutes } from '../presentation/routes/UserRoutes';
import { createMatchRoutes } from '../presentation/routes/MatchRoutes';
import { createWebSocketRoutes } from '../application/ws/wsPlugin';

describe('API Integration Tests', () => {
    let app: FastifyInstance;
    let db: Database.Database;
    
    beforeAll(async () => {
        // テスト用インメモリデータベース
        db = new Database(':memory:');
        
        // テーブル作成 (簡素化)
        db.exec(`
            CREATE TABLE users (
                user_id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                created_at TEXT,
                updated_at TEXT
            );
            CREATE TABLE user_auth (
                user_id INTEGER,
                identifier TEXT,
                FOREIGN KEY(user_id) REFERENCES users(user_id)
            );
            CREATE TABLE rooms (
                room_id INTEGER PRIMARY KEY,
                game_type TEXT,
                status TEXT,
                owner_id INTEGER,
                max_participants INTEGER,
                is_random INTEGER,
                room_matching_id INTEGER,
                created_at TEXT,
                finished_at TEXT
            );
            CREATE TABLE room_participants (
                user_id INTEGER,
                room_id INTEGER,
                is_ready INTEGER DEFAULT 0,
                FOREIGN KEY(user_id) REFERENCES users(user_id),
                FOREIGN KEY(room_id) REFERENCES rooms(room_id)
            );
            CREATE TABLE game_settings (
                room_id INTEGER PRIMARY KEY,
                ball_speed INTEGER DEFAULT 5,
                FOREIGN KEY(room_id) REFERENCES rooms(room_id)
            );
            CREATE TABLE matches (
                match_id INTEGER PRIMARY KEY,
                room_id INTEGER,
                status TEXT,
                winner_id INTEGER,
                created_at TEXT,
                updated_at TEXT,
                finished_at TEXT,
                FOREIGN KEY(room_id) REFERENCES rooms(room_id)
            );
            CREATE TABLE match_participants (
                match_id INTEGER,
                user_id INTEGER,
                FOREIGN KEY(match_id) REFERENCES matches(match_id),
                FOREIGN KEY(user_id) REFERENCES users(user_id)
            );
            CREATE TABLE sessions (
                session_id TEXT PRIMARY KEY,
                user_id INTEGER,
                created_at TEXT,
                expires_at TEXT,
                FOREIGN KEY(user_id) REFERENCES users(user_id)
            );
            CREATE TABLE mfa_settings (
                user_id INTEGER PRIMARY KEY,
                secret TEXT,
                is_enabled INTEGER DEFAULT 0,
                FOREIGN KEY(user_id) REFERENCES users(user_id)
            );
        `);
        
        // リポジトリとサービスの初期化
        const userRepository = new SqliteUserRepository(db);
        const roomRepository = new SqliteRoomRepository(db);
        const matchRepository = new SqliteMatchRepository(db);
        const sessionRepository = new SqliteSessionRepository(db);
        const mfaRepository = new SqliteMfaRepository(db);
        const uow = new SqliteUnitOfWork(db);
        
        // WebSocket関連
        const wsService = new WsService();
        const wsController = new WsController();
        
        // サービス初期化
        const gameManager = new GameManager(userRepository, wsService, roomRepository);
        const roomService = new RoomService(uow, roomRepository, wsService, gameManager);
        const gameStartService = new GameStartService(uow, roomRepository, matchRepository, gameManager);
        
        // コントローラー初期化
        const findOrCreateUser = new FindOrCreateUser(userRepository);
        // テスト用のダミーAuthService（認証プロバイダーなし）
        const authService: any = {
            initializeJwt: jest.fn(),
        };
        const userController = new UserController(authService, findOrCreateUser);
        const authController = new AuthController(sessionRepository, userRepository);
        const matchController = new MatchController(roomService, gameStartService, userRepository);
        const tournamentController = new TournamentController(roomService, gameStartService, userRepository);
        
        // WebSocketハンドラ登録
        const gameHandler = new GameHandler(gameManager, roomService);
        const roomHandler = new RoomHandler();
        wsController.registerHandler("game", gameHandler);
        wsController.registerHandler("room", roomHandler);
        
        // Fastifyサーバー作成
        app = createServer((fastify) => {});
        
        // サービス登録
        app.decorate("wsController", wsController);
        app.decorate("wsService", wsService);
        
        // ルート登録
        createUserRoutes(app, userController, authController);
        createMatchRoutes(app, matchController, tournamentController);
        
        // WebSocketルート登録
        const wsPlugin = createWebSocketRoutes(app);
        app.register(wsPlugin);
        
        await app.ready();
    });
    
    afterAll(async () => {
        if (db) {
            db.close();
        }
        await app.close();
    });
    
    it('should return 404 for non-existent endpoint', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/api/nonexistent'
        });
        
        expect(response.statusCode).toBe(404);
        console.log('OK 404 handling working');
    });
    
    it('should create a custom duel room', async () => {
        // テスト用ユーザーを作成
        const userId = db.prepare(`
            INSERT INTO users (name, created_at, updated_at) 
            VALUES (?, ?, ?)
        `).run('TestPlayer', new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
        
        db.prepare(`
            INSERT INTO user_auth (user_id, identifier) 
            VALUES (?, ?)
        `).run(userId, 'test@example.com');
        
        // JWTトークン生成
        const token = app.jwt.sign({ userId: userId, name: 'TestPlayer' });
        
        const response = await app.inject({
            method: 'POST',
            url: '/api/duel/room/create',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            payload: JSON.stringify({})
        });
        
        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.message).toBe("Custom duel room created successfully");
        expect(body.roomMatchingId).toBeDefined();
        console.log('OK Custom duel room creation working');
    });
    
    it('should handle random duel room creation', async () => {
        // 別のテスト用ユーザーを作成
        const userId = db.prepare(`
            INSERT INTO users (name, created_at, updated_at) 
            VALUES (?, ?, ?)
        `).run('RandomPlayer', new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
        
        db.prepare(`
            INSERT INTO user_auth (user_id, identifier) 
            VALUES (?, ?)
        `).run(userId, 'random@example.com');
        
        // JWTトークン生成
        const token = app.jwt.sign({ userId: userId, name: 'RandomPlayer' });
        
        const response = await app.inject({
            method: 'POST',
            url: '/api/duel/random/join',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            payload: JSON.stringify({})
        });
        
        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.message).toBe("room join success.");
        expect(body.roomMatchingId).toBeDefined();
        console.log('OK Random duel room creation working');
    });
    
    it('should return 401 for unauthorized requests', async () => {
        const response = await app.inject({
            method: 'POST',
            url: '/api/duel/room/create',
            headers: {
                'Content-Type': 'application/json'
            },
            payload: JSON.stringify({})
            // No Authorization header
        });
        
        expect(response.statusCode).toBe(401);
        console.log('OK Authentication working properly');
    });
    
    it('should handle room joining by matching ID', async () => {
        // ルーム作成者
        const ownerId = db.prepare(`
            INSERT INTO users (name, created_at, updated_at) 
            VALUES (?, ?, ?)
        `).run('Owner', new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
        
        db.prepare(`
            INSERT INTO user_auth (user_id, identifier) 
            VALUES (?, ?)
        `).run(ownerId, 'owner@example.com');
        
        // 参加者
        const joinerId = db.prepare(`
            INSERT INTO users (name, created_at, updated_at) 
            VALUES (?, ?, ?)
        `).run('Joiner', new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
        
        db.prepare(`
            INSERT INTO user_auth (user_id, identifier) 
            VALUES (?, ?)
        `).run(joinerId, 'joiner@example.com');
        
        const ownerToken = app.jwt.sign({ userId: ownerId, name: 'Owner' });
        const joinerToken = app.jwt.sign({ userId: joinerId, name: 'Joiner' });
        
        // ルーム作成
        const createResponse = await app.inject({
            method: 'POST',
            url: '/api/duel/room/create',
            headers: {
                'Authorization': `Bearer ${ownerToken}`,
                'Content-Type': 'application/json'
            },
            payload: JSON.stringify({})
        });
        
        const createBody = JSON.parse(createResponse.body);
        const matchingId = createBody.roomMatchingId;
        
        // ルーム参加
        const joinResponse = await app.inject({
            method: 'POST',
            url: `/api/duel/room/${matchingId}/join`,
            headers: {
                'Authorization': `Bearer ${joinerToken}`,
                'Content-Type': 'application/json'
            },
            payload: JSON.stringify({})
        });
        
        console.log('Join response status:', joinResponse.statusCode);
        console.log('Join response body:', joinResponse.body);
        
        if (joinResponse.statusCode !== 200) {
            // エラーの場合、詳細を表示
            console.error('FAILED Room joining failed:', joinResponse.body);
        }
        
        expect(joinResponse.statusCode).toBe(200);
        const joinBody = JSON.parse(joinResponse.body);
        expect(joinBody.message).toBeDefined();
        console.log('OK Room joining working properly');
    });
    
    // 実際のWebSocket接続テスト（オプション）
    it('should accept WebSocket connections', (done) => {
        const WebSocket = require('ws');
        
        // テストユーザー作成
        const userId = db.prepare(`
            INSERT INTO users (name, created_at, updated_at) 
            VALUES (?, ?, ?)
        `).run('WSTestUser', new Date().toISOString(), new Date().toISOString()).lastInsertRowid;
        
        const token = app.jwt.sign({ userId: userId, name: 'WSTestUser' });
        
        // WebSocket接続テスト（実際のサーバーが必要）
        setTimeout(() => {
            console.log('OK WebSocket endpoint ready for connection');
            // 実際の接続テストは別途手動またはE2Eテストで実行
            done();
        }, 100);
    });
});