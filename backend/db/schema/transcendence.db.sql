PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

/*
    ユーザーに関するテーブル
    - users: ユーザーの基本情報
        - user_auth: ユーザー認証情報
        - user_sessions: ユーザーのセッション管理
*/

CREATE TABLE IF NOT EXISTS "users" (
	"user_id"	INTEGER PRIMARY KEY AUTOINCREMENT,
    "name" VARCHAR(255),
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT 0
);

    -- ON DELETE CASCADE 対応するusersのレコードが削除されると、user_authのレコードも削除される
CREATE TABLE IF NOT EXISTS "user_auth" (
    "auth_id"  INTEGER PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "auth_type" VARCHAR(50) NOT NULL, 
    "identifier" VARCHAR(255) NOT NULL,
    "credentials" VARCHAR(255),
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "user_sessions" (
    "session_id" TEXT PRIMARY KEY,
    "user_id" INTEGER NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id")
);

CREATE TABLE IF NOT EXISTS "user_mfa" (
    "mfa_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL UNIQUE,
    "mfa_type" VARCHAR(50) NOT NULL,
    "secret" TEXT NOT NULL,
    "enabled" INTEGER NOT NULL DEFAULT 0,
    "verified_at" TEXT,
    "fail_count" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "user_game_stats" (
    "stats_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "game_type" VARCHAR(50) NOT NULL,
    "current_rating" INTEGER DEFAULT 1500 NOT NULL,
    "highest_rating" INTEGER DEFAULT 1500 NOT NULL,
    "total_wins" INTEGER DEFAULT 0 NOT NULL,
    "total_losses" INTEGER DEFAULT 0 NOT NULL,
    "last_played_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "rating_history" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "game_type" VARCHAR(50) NOT NULL,
    "rating" INTEGER NOT NULL,
    "match_id" INTEGER NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE,
    FOREIGN KEY("match_id") REFERENCES "matches"("id")
);

CREATE TABLE IF NOT EXISTS "user_app_settings" (
    "user_id" INTEGER PRIMARY KEY,
    "langage_code" VARCHAR(50) DEFAULT "JA" NOT NULL,
    "thema" VARCHAR(50) DEFAULT "NOMAL" NOT NULL,
    "sound_volume" DECIMAL DEFAULT 0.3 NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

/*
    ゲームに関するテーブル
    - rooms: ゲームルームの情報
        - room_participants: ルームの参加者情報
        - tournaments: トーナメント情報
            - tournament_matches: トーナメントのマッチ情報
        - duels: 1on1情報
        - matches: ゲームのマッチ情報
            - match_participants: マッチの参加者情報
        - game_settings: ゲーム設定の情報
*/

CREATE TABLE IF NOT EXISTS "rooms" (
    "room_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "game_type" VARCHAR(50) NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "owner_id" INTEGER,
    "max_participants" INTEGER NOT NULL,
    "is_random" BOOLEAN NOT NULL DEFAULT 0,
    "room_matching_id" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME,
    FOREIGN KEY("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "room_participants" (
    "user_id" INTEGER NOT NULL,
    "room_id" INTEGER NOT NULL,
    "is_ready" BOOLEAN NOT NULL DEFAULT 0,
    "final_rank" INTEGER,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE,
    FOREIGN KEY("room_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "tournaments" (
    "tournament_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "room_id" INTEGER NOT NULL,
    "winner_id" INTEGER,
    "name" VARCHAR(50),
    "participants" INTEGER NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME,
    FOREIGN KEY("room_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE,
    FOREIGN KEY("winner_id") REFERENCES "users"("user_id") ON DELETE SET NULL,
    FOREIGN KEY ("tournament_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "tournament_matches" (
    "match_id" INTEGER PRIMARY KEY,
    "tournament_id" INTEGER NOT NULL,
    "round_number" INTEGER NOT NULL,
    "match_order_in_round" INTEGER NOT NULL,
    "is_bye" BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY ("match_id") REFERENCES "matches"("match_id") ON DELETE CASCADE,
    FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("tournament_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "matches" (
    "match_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "room_id" INTEGER NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "winner_id" INTEGER,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY("winner_id") REFERENCES "users"("user_id") ON DELETE SET NULL,
    FOREIGN KEY("room_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "match_participants" (
    "user_id" INTEGER NOT NULL,
    "match_id" INTEGER NOT NULL,
    "is_winner" BOOLEAN,
    "final_score" INTEGER,
    FOREIGN KEY("match_id") REFERENCES "matches"("match_id") ON DELETE CASCADE,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "game_settings" (
    "room_id" INTEGER PRIMARY KEY,
    "ball_speed" INTEGER NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("room_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE
);

COMMIT;
