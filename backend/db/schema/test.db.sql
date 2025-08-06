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
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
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

/*
    ゲームに関するテーブル
    - rooms: ゲームルームの情報
        - tournaments: トーナメント情報
            - tournament_matches: トーナメントのマッチ情報
            - tournament_participants: トーナメントの参加者情報
        - duels: 1on1情報
        - matches: ゲームのマッチ情報
            - match_participants: マッチの参加者情報
        - game_settings: ゲーム設定の情報
*/

CREATE TABLE IF NOT EXISTS "rooms" (
    "room_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "game_type" VARCHAR(50) NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "game_setting_id" INTEGER NOT NULL,
    "is_random" BOOLEAN NOT NULL DEFAULT 0,
    "room_matching_id" INTEGER NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE,
    FOREIGN KEY("game_setting_id") REFERENCES "game_settings"("game_setting_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "tournaments" (
    "tournament_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "winner_id" INTEGER,
    "name" VARCHAR(255) NOT NULL,
    "participants" INTEGER NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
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

CREATE TABLE IF NOT EXISTS "tournament_participants" (
    "participant_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "tournament_id" INTEGER NOT NULL,
    "final_tournament_rank" INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY("tournament_id") REFERENCES "tournaments"("tournament_id") ON DELETE CASCADE,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "duels" (
    "duels_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "match_id" INTEGER NOT NULL,
    FOREIGN KEY("match_id") REFERENCES "matches"("match_id") ON DELETE CASCADE,
    FOREIGN KEY("duels_id") REFERENCES "rooms"("room_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "matches" (
    "match_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "status" VARCHAR(50) NOT NULL,
    "winner_id" INTEGER,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "finished_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("winner_id") REFERENCES "users"("user_id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "match_participants" (
    "user_id" INTEGER NOT NULL,
    "match_id" INTEGER NOT NULL,
    "is_winner" BOOLEAN NOT NULL DEFAULT 0,
    "final_score" INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY("match_id") REFERENCES "matches"("match_id") ON DELETE CASCADE,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "game_settings" (
    "game_setting_id" INTEGER PRIMARY KEY,
    "ball_speed" INTEGER NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);

COMMIT;
