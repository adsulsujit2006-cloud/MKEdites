import crypto from "node:crypto";
import { db } from "./db.js";

const { TOKEN_SECRET, ADMIN_EMAILS = "" } = process.env;
export const allowed = ADMIN_EMAILS.toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);

await db.query(`CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(200) NOT NULL,
  verified TINYINT NOT NULL DEFAULT 0,
  otp VARCHAR(64),
  otp_expires BIGINT,
  otp_sent BIGINT,
  attempts INT NOT NULL DEFAULT 0
)`);

export const sign = (v) => crypto.createHmac("sha256", TOKEN_SECRET).update(v).digest("hex");
export const safeEqual = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const hashPassword = (p, salt = crypto.randomBytes(16).toString("hex")) =>
  `${salt}:${crypto.scryptSync(p, salt, 32).toString("hex")}`;
export const checkPassword = (p, saved) => safeEqual(hashPassword(p, saved.split(":")[0]), saved);

export const read = (req) => ({
  name: String(req.body?.name ?? "").trim().slice(0, 80),
  email: String(req.body?.email ?? "").trim().toLowerCase(),
  password: String(req.body?.password ?? ""),
  otp: String(req.body?.otp ?? "").trim(),
});
export const findAdmin = async (email) =>
  (await db.execute("SELECT * FROM admins WHERE email=?", [email]))[0][0];
export const fail = (res, code, error) => res.status(code).json({ error });

const failures = new Map();

export async function login(req, res) {
  const { email, password } = read(req);
  const key = `${req.ip}:${email}`;
  const f = failures.get(key);
  const recent = f && f.until > Date.now();
  if (recent && f.count >= 10) return fail(res, 429, "Try again after 15 minutes");

  const user = await findAdmin(email);
  if (!user?.verified || !allowed.includes(email) || !checkPassword(password, user.password)) {
    failures.set(key, { count: recent ? f.count + 1 : 1, until: Date.now() + 900000 });
    return fail(res, 401, "Wrong email or password, or email not verified");
  }
  failures.delete(key);
  const exp = String(Date.now() + 8 * 3600 * 1000);
  res.json({ token: `${exp}.${sign(exp)}` });
}

export function requireAdmin(req, res, next) {
  const [exp = "", mac = ""] = (req.headers.authorization?.slice(7) ?? "").split(".");
  if (Number(exp) > Date.now() && safeEqual(mac, sign(exp))) return next();
  fail(res, 401, "Please log in again");
}