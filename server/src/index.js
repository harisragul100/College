import "dotenv/config";
import express from "express";
import cors from "cors";
import { ensureAdmin, login, requireAuth } from "./auth.js";
import { pool, initializeDatabase } from "./db.js";
import { router } from "./routes.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Set DATABASE_URL and a JWT_SECRET of at least 32 characters.");
}

app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",").map((origin) => origin.trim()) ?? "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable", error: "Database connection failed." });
  }
});
app.post("/api/auth/login", login);
app.use("/api", requireAuth, router);
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

await initializeDatabase();
await ensureAdmin();
const server = app.listen(port, () => {
  console.log(`College Management API listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close();
  await pool.end();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
