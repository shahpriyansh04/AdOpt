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
      target_audience TEXT,
      images_json TEXT,
      headline TEXT,
      body TEXT,
      cta TEXT,
      image_url TEXT,
      n8n_response_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS scrape_jobs (
      job_id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      normalized_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      queue_position INTEGER,
      estimated_time_ms INTEGER,
      error_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS brand_dna (
      job_id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      normalized_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      meta_json TEXT,
      visual_candidates_json TEXT,
      computed_styles_json TEXT,
      palette_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migration: Add target_audience column if it doesn't exist
  try {
    db.prepare("SELECT target_audience FROM ads LIMIT 1").get();
  } catch (e) {
    // Column doesn't exist, add it
    db.exec("ALTER TABLE ads ADD COLUMN target_audience TEXT");
  }

  // Migration: Add LLM-generated fields to brand_dna
  const llmFields = ['summary', 'tagline', 'tone_json', 'values_json', 'aesthetic_json', 'all_images_json', 'pages_crawled'];
  for (const field of llmFields) {
    try {
      db.prepare(`SELECT ${field} FROM brand_dna LIMIT 1`).get();
    } catch (e) {
      db.exec(`ALTER TABLE brand_dna ADD COLUMN ${field} TEXT`);
    }
  }

  // Migration: Add user_id column to scrape_jobs
  try {
    db.prepare("SELECT user_id FROM scrape_jobs LIMIT 1").get();
  } catch (e) {
    db.exec("ALTER TABLE scrape_jobs ADD COLUMN user_id INTEGER REFERENCES users(id)");
  }

  // Migration: Add user_id column to brand_dna
  try {
    db.prepare("SELECT user_id FROM brand_dna LIMIT 1").get();
  } catch (e) {
    db.exec("ALTER TABLE brand_dna ADD COLUMN user_id INTEGER REFERENCES users(id)");
  }

  // Migration: Add Instagram and overall DNA fields to brand_dna
  const instagramFields = ['instagram_username', 'instagram_posts', 'instagram_dna', 'overall_dna', 'instagram_status'];
  for (const field of instagramFields) {
    try {
      db.prepare(`SELECT ${field} FROM brand_dna LIMIT 1`).get();
    } catch (e) {
      db.exec(`ALTER TABLE brand_dna ADD COLUMN ${field} TEXT`);
    }
  }

  // Migration: Add credits column to users table
  try {
    db.prepare("SELECT credits FROM users LIMIT 1").get();
  } catch (e) {
    db.exec("ALTER TABLE users ADD COLUMN credits INTEGER DEFAULT 0");
  }

  // Create credit_transactions table for audit trail
  db.exec(`
    CREATE TABLE IF NOT EXISTS credit_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      type TEXT NOT NULL,
      reference_id TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Create pending_checkouts table to track user -> checkout session mapping
  db.exec(`
    CREATE TABLE IF NOT EXISTS pending_checkouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checkout_session_id TEXT UNIQUE,
      user_id INTEGER NOT NULL,
      package_id TEXT NOT NULL,
      credits INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Migration: Add credits column to pending_checkouts if it doesn't exist
  try {
    db.prepare("SELECT credits FROM pending_checkouts LIMIT 1").get();
  } catch (e) {
    db.exec("ALTER TABLE pending_checkouts ADD COLUMN credits INTEGER DEFAULT 0");
  }

  // Create campaign_suggestions table for auto-generated campaign ideas
  db.exec(`
    CREATE TABLE IF NOT EXISTS campaign_suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      suggestions_json TEXT NOT NULL,
      generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Create campaigns table for actual saved campaigns
  db.exec(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      angle TEXT,
      status TEXT DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Create creatives table for ad creatives within campaigns
  db.exec(`
    CREATE TABLE IF NOT EXISTS creatives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      ad_type TEXT NOT NULL,
      platform TEXT NOT NULL,
      aspect_ratio TEXT,
      headline TEXT,
      description TEXT,
      cta_text TEXT,
      image_url TEXT,
      extra_headlines_json TEXT,
      extra_descriptions_json TEXT,
      n8n_response_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(campaign_id) REFERENCES campaigns(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Migration: Add visibility flags to creatives
  const creativeVisibilityFields = [
    { name: "show_image", defaultValue: 1 },
    { name: "show_headline", defaultValue: 1 },
    { name: "show_description", defaultValue: 1 },
    { name: "show_cta", defaultValue: 1 },
  ];

  for (const field of creativeVisibilityFields) {
    try {
      db.prepare(`SELECT ${field.name} FROM creatives LIMIT 1`).get();
    } catch (e) {
      db.exec(
        `ALTER TABLE creatives ADD COLUMN ${field.name} INTEGER DEFAULT ${field.defaultValue}`
      );
    }
  }

  // Migration: columns added later
  const addedColumns = [
    ["users", "company TEXT"],
    ["users", "website TEXT"],
    ["brand_dna", "ai_mode TEXT"],
    ["campaign_suggestions", "ai_mode TEXT"],
    ["campaigns", "ai_mode TEXT"],
    ["campaigns", "brief_json TEXT"],
    ["creatives", "ai_mode TEXT"],
    ["creatives", "brightness INTEGER DEFAULT 50"],
    ["creatives", "font_size INTEGER"],
  ];
  for (const [table, column] of addedColumns) {
    const name = column.split(" ")[0];
    const exists = db.prepare(`SELECT 1 FROM pragma_table_info(?) WHERE name = ?`).get(table, name);
    if (!exists) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`);
  }

  // Crawls run in this process, so any that were running when it stopped are lost.
  const lost = JSON.stringify({ message: "The analysis was interrupted. Please start it again." });
  db.prepare("UPDATE scrape_jobs SET status = 'failed', error_json = ? WHERE status IN ('queued', 'running')").run(lost);
  db.exec(`
    UPDATE brand_dna SET status = 'failed' WHERE status IN ('queued', 'running');
    UPDATE brand_dna SET instagram_status = 'failed' WHERE instagram_status = 'running';
  `);
}

export function getDb() {
  if (!db) throw new Error("Database not initialized");
  return db;
}


