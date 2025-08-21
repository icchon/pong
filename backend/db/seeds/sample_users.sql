BEGIN TRANSACTION;

INSERT INTO users (name) VALUES ("イチカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "ichika", NULL);

INSERT INTO users (name) VALUES ("ニカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "nika", NULL);

INSERT INTO users (name) VALUES ("サンカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "sanka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "yonka", NULL);

INSERT INTO users (name) VALUES ("ヨンカ２");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "yonka2", NULL);

INSERT INTO users (name) VALUES ("ロッカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "roka", NULL);

INSERT INTO users (name) VALUES ("ナナカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "nanaka", NULL);

INSERT INTO users (name) VALUES ("パカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "paka", NULL);

INSERT INTO users (name) VALUES ("クカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "kuka", NULL);

INSERT INTO users (name) VALUES ("ジュカ");
INSERT INTO user_auth (user_id, auth_type, identifier, credentials)
VALUES (last_insert_rowid(), "google", "juka", NULL);

COMMIT;