BEGIN TRANSACTION;

INSERT INTO users (name) VALUES ("イチカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "github", "ichika", NULL);

INSERT INTO users (name) VALUES ("ニカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "github", "nika", NULL);

INSERT INTO users (name) VALUES ("サンカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "github", "sanka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "github", "yonka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ２");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "github", "yonka2", NULL);

COMMIT;