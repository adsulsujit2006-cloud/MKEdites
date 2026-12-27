import { useState } from "react";
import "./AdminAuth.css";

const TEXT = {
  login: ["Welcome back", "Log in to manage your designs", "Log in", "login"],
  register: ["Create account", "We will email you a 6-digit code", "Send OTP", "register"],
  otp: ["Verify email", "Enter the code from your inbox", "Verify", "verify-otp"],
};

const STEPS = ["register", "otp", "login"];

export default function AdminAuth({ onLogin }) {
  const [step, setStep] = useState("login");
  const [data, setData] = useState({ name: "", email: "", password: "", otp: "" });
  const [msg, setMsg] = useState({ text: "", error: false, id: 0 });
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [title, subtitle, action, path] = TEXT[step];

  const say = (text, error = false) =>
    setMsg((m) => ({ text, error, id: m.id + 1 }));

  const set = (k) => (e) => setData({ ...data, [k]: e.target.value });

  const go = (next) => {
    setStep(next);
    say("");
  };

  const send = async (route) => {
    setBusy(true);
    say("");
    try {
      const res = await fetch("/api/admin/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "Cannot reach the server");
      return out;
    } catch (err) {
      say(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const out = await send(path);
    if (!out) return;
    if (step === "login") {
      sessionStorage.setItem("token", out.token);
      return onLogin(out.token);
    }
    setStep(step === "register" ? "otp" : "login");
    say(out.message);
  };

  const resend = async () => {
    const out = await send("register");
    if (out) say(out.message);
  };

  return (
    <div className="au-page">
      <div
        className={`au-card${
          msg.error ? (msg.id % 2 ? " au-shake-a" : " au-shake-b") : ""
        }`}
      >
        <span className="au-brand">
          Mk<b>Edits</b> Studio
        </span>

        <div className="au-dots" aria-hidden="true">
          {STEPS.map((s) => (
            <i key={s} className={s === step ? "on" : ""} />
          ))}
        </div>

        <form className="au-form" key={step} onSubmit={submit}>
          <h1>{title}</h1>
          <p>{subtitle}</p>

          {step === "register" && (
            <label>
              Name
              <input
                value={data.name}
                onChange={set("name")}
                autoComplete="name"
                required
              />
            </label>
          )}

          {step !== "otp" && (
            <>
              <label>
                Email
                <input
                  type="email"
                  value={data.email}
                  onChange={set("email")}
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password
                <span className="au-pass">
                  <input
                    type={show ? "text" : "password"}
                    value={data.password}
                    onChange={set("password")}
                    autoComplete={
                      step === "login" ? "current-password" : "new-password"
                    }
                    minLength={step === "register" ? 8 : undefined}
                    required
                  />
                  <button type="button" onClick={() => setShow(!show)}>
                    {show ? "Hide" : "Show"}
                  </button>
                </span>
              </label>
            </>
          )}

          {step === "otp" && (
            <label>
              Code sent to {data.email}
              <input
                className="au-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={data.otp}
                autoFocus
                required
                placeholder="••••••"
                onChange={(e) =>
                  setData({ ...data, otp: e.target.value.replace(/\D/g, "") })
                }
              />
            </label>
          )}

          <button className="au-btn" disabled={busy}>
            {busy ? <span className="au-spin" aria-label="Please wait" /> : action}
          </button>

          {step === "otp" && (
            <button
              type="button"
              className="au-link"
              onClick={resend}
              disabled={busy}
            >
              Resend OTP
            </button>
          )}

          <button
            type="button"
            className="au-link"
            disabled={busy}
            onClick={() => go(step === "login" ? "register" : "login")}
          >
            {step === "login" ? "New here? Create account" : "Back to login"}
          </button>
        </form>

        <div role="status">
          {msg.text && (
            <p key={msg.id} className={`au-msg${msg.error ? " error" : ""}`}>
              {msg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}