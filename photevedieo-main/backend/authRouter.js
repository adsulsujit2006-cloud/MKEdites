import crypto from "node:crypto";
import { Router } from "express";
import nodemailer from "nodemailer";
import { db } from "./db.js";
import { allowed, sign, safeEqual, hashPassword, checkPassword, read, findAdmin, fail } from "./auth.js";

const { SMTP_USER, SMTP_PASS = "" } = process.env;
const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s/g, "") },
});

// step 1: save the account and email the OTP
async function register(req, res) {
  const { name, email, password } = read(req);
  if (!name || !email || password.length < 8)
    return fail(res, 400, "Enter name, email and a password of 8 or more characters");
  if (!allowed.includes(email)) return fail(res, 403, "This email is not in ADMIN_EMAILS");

  const user = await findAdmin(email);
  if (user?.verified) return fail(res, 409, "Account already exists. Please log in");
  if (user && Date.now() - user.otp_sent < 60000) return fail(res, 429, "Wait 1 minute and try again");

  const otp = String(crypto.randomInt(100000, 1000000));
  try {
    await mailer.sendMail({
      from: SMTP_USER,
      to: email,
      subject: "MkEdits admin OTP",
      text: `Your OTP is ${otp}. It expires in 10 minutes.`,
    });
  } catch (err) {
    console.error(err);
    return fail(res, 502, "Email not sent. Check SMTP_USER and SMTP_PASS");
  }

  await db.execute(
    `INSERT INTO admins (name, email, password, otp, otp_expires, otp_sent) VALUES (?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), password=VALUES(password), otp=VALUES(otp),
       otp_expires=VALUES(otp_expires), otp_sent=VALUES(otp_sent), attempts=0`,
    [name, email, hashPassword(password), sign(otp), Date.now() + 600000, Date.now()]
  );
  res.json({ message: "OTP sent to your email" });
}

// step 2: verify the OTP
async function verifyOtp(req, res) {
  const { email, password, otp } = read(req);
  const user = await findAdmin(email);
  if (!user?.otp || user.otp_expires < Date.now()) return fail(res, 400, "OTP expired. Register again");
  if (user.attempts >= 5) return fail(res, 429, "Too many tries. Ask for a new OTP");
  if (!safeEqual(sign(otp), user.otp) || !checkPassword(password, user.password)) {
    await db.execute("UPDATE admins SET attempts=attempts+1 WHERE id=?", [user.id]);
    return fail(res, 400, "Wrong OTP");
  }
  await db.execute("UPDATE admins SET verified=1, otp=NULL WHERE id=?", [user.id]);
  res.json({ message: "Email verified. Now log in" });
}

export const authRouter = Router();
authRouter.post("/register", register);
authRouter.post("/verify-otp", verifyOtp);