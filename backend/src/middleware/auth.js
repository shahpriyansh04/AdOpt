import jwt from "jsonwebtoken";
import { getDb } from "../lib/db.js";

/** Required in production. The fallback only exists so local development works without setup. */
export function jwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set in production");
    return secret || "dev_secret_change_me";
}

export function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Missing token" });
    try {
        const decoded = jwt.verify(token, jwtSecret());
        // Deleted accounts, and ids reused after a database reset, must not pass.
        const user = getDb().prepare("SELECT id, email FROM users WHERE id = ? AND email = ?").get(decoded.sub, decoded.email);
        if (!user) return res.status(401).json({ error: "Invalid token" });
        req.user = user;
        next();
    } catch (e) {
        return res.status(401).json({ error: "Invalid token" });
    }
}

export function issueToken(user) {
    return jwt.sign({ email: user.email }, jwtSecret(), {
        subject: String(user.id),
        expiresIn: "7d",
    });
}
