import { Router } from "express";
import { getDb } from "../lib/db.js";
import bcrypt from "bcryptjs";
import { issueToken, requireAuth } from "../middleware/auth.js";
import { addCredits } from "../services/credits.js";
import { deleteLocalImage } from "../services/storage.js";

const router = Router();

router.post("/signup", (req, res) => {
    const { email, password, name } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) return res.status(400).json({ error: "email and password required" });
    const db = getDb();

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ error: "Email already in use" });

    const passwordHash = bcrypt.hashSync(password, 10);
    const info = db
        .prepare("INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)")
        .run(email, passwordHash, name || null);

    const user = { id: info.lastInsertRowid, email, name: name || null };

    const welcomeCredits = Number(process.env.SIGNUP_CREDITS) || 0;
    if (welcomeCredits > 0) addCredits(user.id, welcomeCredits, null, "Welcome credits", "bonus");

    const token = issueToken(user);
    return res.status(201).json({ user, token });
});

router.post("/login", (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) return res.status(400).json({ error: "email and password required" });
    const db = getDb();
    const row = db.prepare("SELECT id, email, password_hash, name FROM users WHERE email = ?").get(email);
    if (!row) return res.status(401).json({ error: "Invalid credentials" });
    const ok = bcrypt.compareSync(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });
    const user = { id: row.id, email: row.email, name: row.name };
    const token = issueToken(user);
    return res.json({ user, token });
});

const PROFILE_FIELDS = ["name", "email", "company", "website"];

router.get("/me", requireAuth, (req, res) => {
    const user = getDb().prepare("SELECT id, email, name, company, website, created_at FROM users WHERE id = ?").get(req.user.id);
    return res.json({ user });
});

router.patch("/me", requireAuth, (req, res) => {
    const db = getDb();
    const changes = Object.fromEntries(
        PROFILE_FIELDS.filter((f) => typeof req.body?.[f] === "string").map((f) => [f, req.body[f].trim().slice(0, 200)])
    );
    if (Object.keys(changes).length === 0) return res.status(400).json({ error: "Nothing to update" });
    if ("email" in changes) {
        if (!/^\S+@\S+\.\S+$/.test(changes.email)) return res.status(400).json({ error: "Enter a valid email address" });
        const taken = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").get(changes.email, req.user.id);
        if (taken) return res.status(409).json({ error: "Email already in use" });
    }

    const columns = Object.keys(changes);
    db.prepare(`UPDATE users SET ${columns.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`)
        .run(...columns.map((c) => changes[c] || null), req.user.id);

    const user = db.prepare("SELECT id, email, name, company, website, created_at FROM users WHERE id = ?").get(req.user.id);
    // The token carries the email, so a changed email needs a new one.
    return res.json({ user, token: issueToken(user) });
});

/** Deletes brand DNA, campaigns and creatives, with their local image files. */
function deleteBrandData(db, userId) {
    const images = db.prepare("SELECT image_url FROM creatives WHERE user_id = ?").all(userId);
    for (const table of ["creatives", "campaigns", "campaign_suggestions", "brand_dna", "scrape_jobs"]) {
        db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(userId);
    }
    return images.map((row) => row.image_url);
}

/** Start over with a new brand. The account and its credits stay. */
router.delete("/me/data", requireAuth, (req, res) => {
    const db = getDb();
    db.transaction(() => deleteBrandData(db, req.user.id))().forEach(deleteLocalImage);
    return res.json({ success: true });
});

router.delete("/me", requireAuth, (req, res) => {
    const db = getDb();
    const userId = req.user.id;
    db.transaction(() => {
        const images = deleteBrandData(db, userId);
        for (const table of ["credit_transactions", "pending_checkouts", "ads"]) {
            db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(userId);
        }
        db.prepare("DELETE FROM users WHERE id = ?").run(userId);
        return images;
    })().forEach(deleteLocalImage);
    return res.json({ success: true });
});

export default router;


