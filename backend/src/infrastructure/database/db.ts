const Database = require("better-sqlite3");
const dbpath = "../../../db/data/test.db";

export const db = new Database(dbpath);

console.log("Connected to the database at", dbpath);
