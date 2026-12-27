import { Router } from "express";
import { db } from "./db.js";
import { requireAdmin } from "./auth.js";

await db.query(`CREATE TABLE IF NOT EXISTS site_content (
  name VARCHAR(30) PRIMARY KEY,
  data TEXT NOT NULL
) CHARACTER SET utf8mb4`);

const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

export const heroRouter = Router();

heroRouter.get("/hero", async (req, res) => {
  const [rows] = await db.query("SELECT data FROM site_content WHERE name='hero'");
  res.json(rows[0] ? JSON.parse(rows[0].data) : null);
});

heroRouter.put("/hero", requireAdmin, async (req, res) => {
  const { slides, trust } = req.body ?? {};
  const ok =
    Array.isArray(slides) && slides.length >= 1 && slides.length <= 8 &&
    slides.every((s) => text(s?.blessing, 100) && text(s?.title, 150) && text(s?.text, 300)) &&
    Array.isArray(trust) && trust.length === 3 &&
    trust.every((t) => text(t?.value, 30) && text(t?.label, 60));
  if (!ok) return res.status(400).json({ error: "Fill every field (text may be too long)" });

  const data = JSON.stringify({ slides, trust });
  await db.execute(
    "INSERT INTO site_content (name, data) VALUES ('hero', ?) ON DUPLICATE KEY UPDATE data=VALUES(data)",
    [data]
  );
  res.json({ ok: true });
});