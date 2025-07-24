import sqlite3 from "sqlite3";

const dbpath = "../../../db/data/test.db";

export const db = new sqlite3.Database(dbpath);

console.log("Connected to the database at", dbpath);