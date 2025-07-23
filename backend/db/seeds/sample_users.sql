BEGIN TRANSACTION;

INSERT INTO users (name) VALUES ("イチカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("1", last_insert_rowid(), "github", "ichika", NULL);

INSERT INTO users (name) VALUES ("ニカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("2", last_insert_rowid(), "github", "nika", NULL);

INSERT INTO users (name) VALUES ("サンカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("3", last_insert_rowid(), "github", "sanka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("4", last_insert_rowid(), "github", "yonka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ２");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("5", last_insert_rowid(), "github", "yonka2", NULL);

COMMIT;