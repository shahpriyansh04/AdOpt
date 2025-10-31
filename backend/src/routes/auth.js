import { Router } from "express";
import { getDb } from "../lib/db.js";
import bcrypt from "bcryptjs";
import { issueToken } from "../middleware/auth.js";

const router = Router();

router.post("/signup", (req, res) => {
    const { email, password, name } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "email and password required" });
    const db = getDb();

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ error: "Email already in use" });

    const passwordHash = bcrypt.hashSync(password, 10);
    const info = db
        .prepare("INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)")
        .run(email, passwordHash, name || null);

    const user = { id: info.lastInsertRowid, email, name: name || null };
    const token = issueToken(user);
    return res.status(201).json({ user, token });
});

router.post("/login", (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "email and password required" });
    const db = getDb();
    const row = db.prepare("SELECT id, email, password_hash, name FROM users WHERE email = ?").get(email);
    if (!row) return res.status(401).json({ error: "Invalid credentials" });
    const ok = bcrypt.compareSync(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });
    const user = { id: row.id, email: row.email, name: row.name };
    const token = issueToken(user);
    return res.json({ user, token });
});

export default router;


