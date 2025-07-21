PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

/*
    ユーザーに関するテーブル
    - users: ユーザーの基本情報
    - user_auth: ユーザー認証情報
*/

CREATE TABLE IF NOT EXISTS "users" (
	"user_id"	INTEGER PRIMARY KEY AUTOINCREMENT,
    "name" VARCHAR(255),
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);

    -- ON DELETE CASCADE 対応するusersのレコードが削除されると、user_authのレコードも削除される
CREATE TABLE IF NOT EXISTS "user_auth" (
    "auth_id" VARCHAR(255) PRIMARY KEY,
    "user_id" INTEGER NOT NULL,
    "auth_type" VARCHAR(50) NOT NULL, 
    "identifier" VARCHAR(255) NOT NULL,
    "credentials" VARCHAR(255) NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE
);

/*
    ゲームに関するテーブル
    - rooms: ゲームルームの情報
    - game_settings: ゲーム設定の情報
*/

CREATE TABLE IF NOT EXISTS "game_settings" (
    "game_setting_id" INTEGER PRIMARY KEY,
    "ball_speed" INTEGER NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS "rooms" (
    "room_id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "status" VARCHAR(50) NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "game_setting_id" INTEGER NOT NULL,
    "is_random" BOOLEAN NOT NULL DEFAULT 0,
    "room_matching_id" INTEGER NOT NULL,
    "created_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    FOREIGN KEY("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE,
    FOREIGN KEY("game_setting_id") REFERENCES "game_settings"("game_setting_id") ON DELETE CASCADE
);

COMMIT;