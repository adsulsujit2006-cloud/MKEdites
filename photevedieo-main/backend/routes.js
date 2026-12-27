import { Router } from "express";
import { db } from "./db.js";
import { login, requireAdmin } from "./auth.js";

const router = Router();

const SIZES = ["Landscape", "Portrait", "Square", "Vertical Feed", "Classic Landscape",
  "Classic Portrait", "Photography", "Ultrawide", "Cinematic Widescreen", "Panoramic"];

function validate(req, res, next) {
  const { type, sub, price, orient, url } = req.body ?? {};
  const shape = req.body?.shape ?? "";
  const ok =
    ["Videos", "Photos"].includes(type) &&
    typeof sub === "string" && sub.length > 0 && sub.length <= 60 &&
    Number.isInteger(price) && price >= 0 &&
    SIZES.includes(orient) &&
    typeof shape === "string" && shape.length <= 40 &&
    typeof url === "string" && url.length <= 500 &&
    url.startsWith(`https://res.cloudinary.com/${process.env.CLOUD_NAME}/`);
  if (!ok) return res.status(400).json({ error: "Invalid item data" });
  req.values = [type, sub, price, orient, url, shape];
  next();
}

router.post("/admin/login", login);

router.get("/items", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM items ORDER BY id");
  res.json(rows);
});

router.post("/items", requireAdmin, validate, async (req, res) => {
  const [r] = await db.execute(
    "INSERT INTO items (type, sub, price, orient, url, shape) VALUES (?,?,?,?,?,?)", req.values);
  res.status(201).json({ id: r.insertId });
});

router.put("/items/:id", requireAdmin, validate, async (req, res) => {
  const [r] = await db.execute(
    "UPDATE items SET type=?, sub=?, price=?, orient=?, url=?, shape=? WHERE id=?",
    [...req.values, req.params.id]);
  if (!r.affectedRows) return res.status(404).json({ error: "Item not found" });
  res.json({ ok: true });
});

router.delete("/items/:id", requireAdmin, async (req, res) => {
  const [r] = await db.execute("DELETE FROM items WHERE id=?", [req.params.id]);
  if (!r.affectedRows) return res.status(404).json({ error: "Item not found" });
  res.json({ ok: true });
});

export default router;