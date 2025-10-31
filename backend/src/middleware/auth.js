import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Missing token" });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev_secret_change_me");
        req.user = { id: decoded.sub, email: decoded.email };
        next();
    } catch (e) {
        return res.status(401).json({ error: "Invalid token" });
    }
}

export function issueToken(user) {
    const payload = { email: user.email };
    const token = jwt.sign(payload, process.env.JWT_SECRET || "dev_secret_change_me", {
        subject: String(user.id),
        expiresIn: "7d",
    });
    return token;
}


