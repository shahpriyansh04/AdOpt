import { getDb } from "../lib/db.js";

/**
 * Get user's current credit balance
 */
export function getUserCredits(userId) {
  const db = getDb();
  const row = db.prepare("SELECT credits FROM users WHERE id = ?").get(userId);
  return row?.credits ?? 0;
}

/**
 * Check if user has enough credits
 */
export function hasCredits(userId, amount = 1) {
  return getUserCredits(userId) >= amount;
}

/**
 * Add credits to user account (after purchase)
 */
export function addCredits(userId, amount, referenceId = null, description = null, type = "purchase") {
  const db = getDb();
  
  // Update user balance
  db.prepare("UPDATE users SET credits = credits + ? WHERE id = ?").run(amount, userId);
  
  // Log transaction
  db.prepare(`
    INSERT INTO credit_transactions (user_id, amount, type, reference_id, description)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, amount, type, referenceId, description);
  
  return getUserCredits(userId);
}

/**
 * Deduct credits from user account (for ad generation)
 */
export function deductCredits(userId, amount, referenceId = null, description = null) {
  const db = getDb();
  const currentCredits = getUserCredits(userId);
  
  if (currentCredits < amount) {
    throw new Error("Insufficient credits");
  }
  
  // Update user balance
  db.prepare("UPDATE users SET credits = credits - ? WHERE id = ?").run(amount, userId);
  
  // Log transaction (negative amount for deduction)
  db.prepare(`
    INSERT INTO credit_transactions (user_id, amount, type, reference_id, description)
    VALUES (?, ?, 'usage', ?, ?)
  `).run(userId, -amount, referenceId, description);
  
  return getUserCredits(userId);
}

/**
 * Get user's credit transaction history
 */
export function getCreditHistory(userId, limit = 50) {
  const db = getDb();
  return db.prepare(`
    SELECT id, amount, type, reference_id, description, created_at
    FROM credit_transactions
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT ?
  `).all(userId, limit);
}
