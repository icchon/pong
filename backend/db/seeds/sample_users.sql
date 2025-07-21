BEGIN TRANSACTION;

INSERT INTO users (name) VALUES ("イチカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("auth1", last_insert_rowid(), "test_auth_type", "ichika", "credentials1");

INSERT INTO users (name) VALUES ("ニカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("auth2", last_insert_rowid(), "test_auth_type", "nika", "credentials2");

INSERT INTO users (name) VALUES ("サンカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("auth3", last_insert_rowid(), "test_auth_type", "sanka", "credentials3");

INSERT INTO users (name) VALUES ("ヨンカ");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("auth4", last_insert_rowid(), "test_auth_type", "yonka", "credentials4");

INSERT INTO users (name) VALUES ("ヨンカ２");
INSERT INTO user_auth (auth_id, user_id, auth_type, identifier, credentials)
VALUES ("auth5", last_insert_rowid(), "test_auth_type", "yonka2", "credentials5");

COMMIT;