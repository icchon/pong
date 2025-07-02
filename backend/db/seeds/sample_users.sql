BEGIN TRANSACTION;

INSERT INTO user (name) VALUES ("イチカ");
INSERT INTO user_info (id, gender) SELECT last_insert_rowid(), 1;

INSERT INTO user (name) VALUES ("ニカ");
INSERT INTO user_info (id, gender) SELECT last_insert_rowid(), 2;

INSERT INTO user (name) VALUES ("サンカ");
INSERT INTO user_info (id, gender) SELECT last_insert_rowid(), 1;

INSERT INTO user (name) VALUES ("ヨンカ");
INSERT INTO user_info (id, gender) SELECT last_insert_rowid(), 2;

INSERT INTO user (name) VALUES ("ヨンカ２");
INSERT INTO user_info (id, gender) SELECT last_insert_rowid(), 1;

COMMIT;