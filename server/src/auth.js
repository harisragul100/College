import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool } from "./db.js";

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export async function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await pool.query("SELECT id FROM staff_users WHERE email = $1", [email]);
  if (existing.rowCount > 0) return;

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await pool.query(
    "INSERT INTO staff_users (email, password_hash, name) VALUES ($1, $2, $3)",
    [email, passwordHash, "College Administrator"],
  );
  console.log(`Created initial administrator account for ${email}`);
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Enter a valid email and password." });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const result = await pool.query(
      "SELECT id, email, password_hash, name FROM staff_users WHERE email = $1",
      [email],
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }

    const token = jwt.sign(
      { sub: String(user.id), email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "12h" },
    );
    return res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    return next(error);
  }
}

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: "Sign in to continue." });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
}
