import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

let db;

export function initDb() {
    const dbDir = process.env.SQLITE_DIR || ".data";
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
    const dbPath = path.join(dbDir, process.env.SQLITE_FILE || "adopt.sqlite");
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");

    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      brand TEXT,
      product TEXT,
      about_product TEXT,
      main_message TEXT,
      tone TEXT,
      include_cta INTEGER,
      cta_text TEXT,
      images_json TEXT,
      headline TEXT,
      body TEXT,
      cta TEXT,
      image_url TEXT,
      n8n_response_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);
}

export function getDb() {
    if (!db) throw new Error("Database not initialized");
    return db;
}


