# Database Schema Documentation

> The `ads` table belongs to the earlier n8n version. Current code does not use it, see `src/lib/db.js` for all tables.

## Overview
The application uses **SQLite** as the database system, managed through `better-sqlite3`. The database file is stored in the `.data` directory (configurable via `SQLITE_DIR` environment variable) with the default filename `adopt.sqlite` (configurable via `SQLITE_FILE` environment variable).

The database uses **WAL (Write-Ahead Logging)** mode for better concurrency and performance.

## Tables

### 1. `users` Table
Stores user account information for authentication and user management.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique identifier for each user |
| `email` | TEXT | NOT NULL, UNIQUE | User's email address (used for login) |
| `password_hash` | TEXT | NOT NULL | Bcrypt-hashed password |
| `name` | TEXT | NULLABLE | User's display name |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Timestamp when the user account was created |

**Indexes:**
- Primary key on `id`
- Unique constraint on `email`

**Usage:**
- User registration and authentication
- Foreign key reference in `ads` table
- Anonymous user (`anonymous@local`) is created automatically for ad creation when no authenticated user exists

---

### 2. `ads` Table
Stores advertisement data including input parameters, generated content, and n8n workflow responses.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique identifier for each ad |
| `user_id` | INTEGER | NOT NULL, FOREIGN KEY → users(id) | Reference to the user who created the ad |
| `brand` | TEXT | NULLABLE | Brand name for the advertisement |
| `product` | TEXT | NULLABLE | Product name being advertised |
| `about_product` | TEXT | NULLABLE | Description or details about the product |
| `main_message` | TEXT | NULLABLE | Main marketing message for the ad |
| `tone` | TEXT | NULLABLE | Desired tone for the advertisement (e.g., "professional", "casual") |
| `include_cta` | INTEGER | NULLABLE | Boolean flag (0 or 1) indicating if a call-to-action should be included |
| `cta_text` | TEXT | NULLABLE | Custom call-to-action text |
| `target_audience` | TEXT | NULLABLE | Target audience description (added via migration) |
| `images_json` | TEXT | NULLABLE | JSON string array of image references/URLs |
| `headline` | TEXT | NULLABLE | Generated ad headline |
| `body` | TEXT | NULLABLE | Generated ad body copy |
| `cta` | TEXT | NULLABLE | Generated call-to-action text |
| `image_url` | TEXT | NULLABLE | URL to the generated ad image (may point to n8n execution endpoint) |
| `n8n_response_json` | TEXT | NULLABLE | Complete JSON response from n8n workflow execution |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Timestamp when the ad was created |

**Indexes:**
- Primary key on `id`
- Foreign key constraint on `user_id` referencing `users(id)`

**Usage:**
- Stores both input parameters (brand, product, tone, etc.) and generated output (headline, body, cta, image_url)
- The `n8n_response_json` field stores the complete response from the n8n workflow for debugging and fallback image retrieval
- The `images_json` field stores an array of image references as a JSON string
- The `image_url` may contain n8n execution URLs that require API key authentication to access

---

## Relationships

### Foreign Keys
- `ads.user_id` → `users.id`
  - Each ad must be associated with a user
  - If a user is deleted, the foreign key constraint behavior depends on SQLite's default (typically RESTRICT)

---

## Migrations

The database includes a migration mechanism for schema evolution:

1. **Initial Schema Creation**: Tables are created with `CREATE TABLE IF NOT EXISTS` to allow safe initialization
2. **`target_audience` Column Migration**: The `target_audience` column was added to the `ads` table via a runtime migration that checks for column existence before adding it

---

## Database Operations

### Common Queries

**User Operations:**
- User lookup by email: `SELECT * FROM users WHERE email = ?`
- User creation: `INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)`
- User authentication: `SELECT id, email, password_hash, name FROM users WHERE email = ?`

**Ad Operations:**
- List all ads: `SELECT id, brand, product, headline, body, cta, image_url, created_at FROM ads ORDER BY id DESC`
- Get single ad: `SELECT * FROM ads WHERE id = ?`
- Create ad: `INSERT INTO ads (user_id, brand, product, ..., n8n_response_json) VALUES (?, ?, ?, ...)`
- Get ad image data: `SELECT image_url, n8n_response_json FROM ads WHERE id = ?`

---

## Notes

1. **Anonymous User**: The system automatically creates an anonymous user (`anonymous@local`) if it doesn't exist when creating ads without authentication. This ensures foreign key integrity.

2. **JSON Storage**: The `images_json` and `n8n_response_json` fields store JSON as TEXT. The application parses these fields when needed.

3. **Image Handling**: The `image_url` field may contain:
   - Direct image URLs
   - n8n execution URLs (format: `.../executions/{executionId}...`)
   - The system can extract base64-encoded images from `n8n_response_json` as a fallback

4. **Boolean Storage**: The `include_cta` field uses INTEGER (0 or 1) to represent boolean values, which is standard SQLite practice.

5. **Timestamps**: Both tables use `DATETIME DEFAULT CURRENT_TIMESTAMP` for automatic timestamp tracking.

---

## Environment Variables

- `SQLITE_DIR`: Directory where the database file is stored (default: `.data`)
- `SQLITE_FILE`: Name of the database file (default: `adopt.sqlite`)

