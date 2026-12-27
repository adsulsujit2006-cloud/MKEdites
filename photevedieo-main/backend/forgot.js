import crypto from "node:crypto";
import { Router } from "express";
import nodemailer from "nodemailer";
import { db } from "./db.js";

const { TOKEN_SECRET, SMTP_USER, SMTP_PASS = "", ADMIN_EMAILS = "" } = process.env;
const allowed = ADMIN_EMAILS.toLowerCase().split(",").map((e) => e.trim());
const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s/g, "") },
});

const sign = (otp) => crypto.createHmac("sha256", TOKEN_SECRET).update("reset:" + otp).digest("hex");

async function findAdmin(req) {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  if (!allowed.includes(email)) return null;
  const [rows] = await db.execute("SELECT * FROM admins WHERE email=? AND verified=1", [email]);
  return rows[0];
}

export const forgotRouter = Router();

forgotRouter.post("/forgot-password", async (req, res) => {
  const user = await findAdmin(req);
  // after 5 wrong tries wait 15 minutes, otherwise 1 minute
  const wait = user?.attempts >= 5 ? 900000 : 60000;

  if (user && Date.now() - user.otp_sent >= wait) {
    const otp = String(crypto.randomInt(100000, 1000000));
    try {
      await mailer.sendMail({
        from: SMTP_USER,
        to: user.email,
        subject: "MkEdits password reset OTP",
        text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`,
      });
    } catch (err) {
      console.error(err);
      return res.status(502).json({ error: "Email not sent. Check SMTP settings" });
    }
    await db.execute("UPDATE admins SET otp=?, otp_expires=?, otp_sent=?, attempts=0 WHERE id=?",
      [sign(otp), Date.now() + 600000, Date.now(), user.id]);
  }
  res.json({ message: "If the account exists, an OTP was sent. Check your email" });
});

forgotRouter.post("/reset-password", async (req, res) => {
  const password = String(req.body?.password ?? "");
  const otp = String(req.body?.otp ?? "").trim();
  if (password.length < 8) return res.status(400).json({ error: "Password needs 8 or more characters" });

  const user = await findAdmin(req);
  const bad = () => res.status(400).json({ error: "Wrong or expired OTP" });
  if (!user?.otp || user.otp_expires < Date.now() || user.attempts >= 5) return bad();
  if (sign(otp) !== user.otp) {
    await db.execute("UPDATE admins SET attempts=attempts+1 WHERE id=?", [user.id]);
    return bad();
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = `${salt}:${crypto.scryptSync(password, salt, 32).toString("hex")}`;
  await db.execute("UPDATE admins SET password=?, otp=NULL, attempts=0 WHERE id=?", [hash, user.id]);
  res.json({ message: "Password changed. Log in now" });
});