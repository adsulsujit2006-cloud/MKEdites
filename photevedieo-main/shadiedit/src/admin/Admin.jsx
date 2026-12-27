import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../data/videos";
import { SHAPES } from "../data/shapes";
import { uploadToCloudinary } from "../utils/cloudinary";
import HeroEditor from "./HeroEditor";
import "./admin.css";

const SIZES = [
  ["Landscape", "16:9"], ["Portrait", "9:16"], ["Square", "1:1"], ["Vertical Feed", "4:5"],
  ["Classic Landscape", "4:3"], ["Classic Portrait", "3:4"], ["Photography", "3:2"],
  ["Ultrawide", "21:9"], ["Cinematic Widescreen", "2.39:1"], ["Panoramic", "3:1"],
];

const BLANK = {
  type: "Videos",
  sub: "",
  price: 199,
  orient: "",
  shape: "",
  url: "",
};

const SCREENS = {
  // step: [title, button text, API route]
  login: ["Admin login", "Log in", "login"],
  register: ["Create account", "Register", "register"],
  otp: ["Verify email", "Verify", "verify-otp"],
  forgot: ["Forgot password", "Send OTP", "forgot-password"],
  reset: ["New password", "Change password", "reset-password"],
};
const NEXT = { register: "otp", otp: "login", forgot: "reset", reset: "login" };

/* ---------- register, OTP, login and forgot password ---------- */
function AuthScreen({ onLogin }) {
  const [step, setStep] = useState("login");
  const [data, setData] = useState({ name: "", email: "", password: "", otp: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, action, route] = SCREENS[step];

  const set = (k) => (e) => setData({ ...data, [k]: e.target.value });
  const clearSecrets = () => setData((d) => ({ ...d, password: "", otp: "" }));
  const go = (next) => {
    setStep(next);
    setMsg("");
    clearSecrets();
  };

  const send = async (path) => {
    setBusy(true);
    setMsg("Please wait…");
    try {
      const res = await fetch("/api/admin/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "Cannot reach the server");
      setMsg(out.message || "");
      return out;
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const out = await send(route);
    if (!out) return;
    if (step === "login") return onLogin(out.token);
    // the register OTP step still needs the password
    if (step !== "register") clearSecrets();
    setStep(NEXT[step]);
  };

  return (
    <div className="adm-shell">
      <form className="adm login" onSubmit={submit} key={step}>
        <span className="adm-pill">MK Studio</span>
        <h1>{title}</h1>

        {step === "register" && (
          <label>Name<input value={data.name} onChange={set("name")} required /></label>
        )}
        {["login", "register", "forgot"].includes(step) && (
          <label>Email
            <input type="email" value={data.email} onChange={set("email")} autoComplete="email" required />
          </label>
        )}
        {["otp", "reset"].includes(step) && (
          <label>6-digit OTP
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={data.otp}
              onChange={set("otp")}
              required
            />
          </label>
        )}
        {["login", "register", "reset"].includes(step) && (
          <label>{step === "reset" ? "New password" : "Password"}
            <input
              type="password"
              value={data.password}
              onChange={set("password")}
              autoComplete={step === "login" ? "current-password" : "new-password"}
              minLength={step === "login" ? undefined : 8}
              required
            />
          </label>
        )}

        <button className="btn primary" disabled={busy}>{action}</button>

        {["otp", "reset"].includes(step) && (
          <button
            type="button"
            className="btn ghost"
            disabled={busy}
            onClick={() => send(step === "otp" ? "register" : "forgot-password")}
          >
            Resend OTP
          </button>
        )}
        {step === "login" && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => go("forgot")}>
            Forgot password?
          </button>
        )}
        <button
          type="button"
          className="btn ghost"
          disabled={busy}
          onClick={() => go(step === "login" ? "register" : "login")}
        >
          {step === "login" ? "Create account" : "Back to login"}
        </button>

        <p className={`adm-status${msg ? " is-visible" : ""}`} role="status">{msg}</p>
      </form>
    </div>
  );
}

/* ---------- admin panel ---------- */
export default function Admin() {
  const [token, setToken] = useState(sessionStorage.getItem("token"));
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("All");
  const [query, setQuery] = useState("");
  const [dragOver, setDragOver] = useState(false);

  // saved value is "Category" or "Category > Sub category"
  const [category, subCategory = ""] = (form.sub || "").split(" > ");

  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : form.url || ""),
    [file, form.url]
  );

  useEffect(() => {
    if (!file) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [file, previewUrl]);

  const onLogin = (nextToken) => {
    sessionStorage.setItem("token", nextToken);
    setMsg("");
    setToken(nextToken);
  };

  const logout = () => {
    sessionStorage.removeItem("token");
    setToken(null);
  };

  const api = async (path, method = "GET", body) => {
    const res = await fetch("/api" + path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) logout();
    if (!res.ok) throw new Error(data.error || "Cannot reach the server");
    return data;
  };

  const load = async () => {
    setLoading(true);
    try {
      setItems(await api("/items"));
    } catch (e) {
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) load();
  }, [token]);

  const reset = () => {
    setForm(BLANK);
    setEditId(null);
    setFile(null);
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const changeType = (e) => {
    const type = e.target.value;
    setForm({ ...form, type, url: "" });
    setFile(null);
  };

  const setCategory = (e) => {
    const nextCat = e.target.value;
    setForm({ ...form, sub: subCategory ? `${nextCat} > ${subCategory}` : nextCat });
  };

  const setSubCategory = (e) => {
    const nextSub = e.target.value;
    setForm({ ...form, sub: nextSub ? `${category} > ${nextSub}` : category });
  };

  const edit = (item) => {
    setForm({ ...BLANK, ...item, shape: item.shape || "", orient: item.orient || "" });
    setEditId(item.id);
    setFile(null);
    document.querySelector(".adm-studio")?.scrollIntoView({ behavior: "smooth" });
  };

  const save = async (e) => {
    e.preventDefault();
    const cleanSub = (form.sub || "").trim();
    if (!cleanSub) return setMsg("Enter a category");
    if (!file && !form.url) return setMsg("Choose a file first");
    if (file && !file.type.startsWith(form.type === "Videos" ? "video/" : "image/")) {
      return setMsg(`Choose a ${form.type === "Videos" ? "video" : "photo"} file`);
    }
    setBusy(true);
    setMsg(file ? "Uploading…" : "Saving…");
    try {
      const url = file ? await uploadToCloudinary(file) : form.url;
      await api(
        editId ? `/items/${editId}` : "/items",
        editId ? "PUT" : "POST",
        {
          ...form,
          sub: cleanSub,
          orient: (form.orient || "").trim(),
          shape: (form.shape || "").trim(),
          price: Number(form.price),
          url,
        }
      );
      reset();
      setMsg("Saved to catalog");
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this design from the website?")) return;
    setBusy(true);
    try {
      await api(`/items/${id}`, "DELETE");
      if (id === editId) reset();
      setMsg("Removed");
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const videoCount = items.filter((i) => i.type === "Videos").length;
  const photoCount = items.length - videoCount;
  const avgPrice = items.length
    ? Math.round(items.reduce((sum, i) => sum + Number(i.price || 0), 0) / items.length)
    : 0;

  const q = query.trim().toLowerCase();
  const visibleItems = items.filter(
    (i) =>
      (tab === "All" || i.type === tab) &&
      (!q || [i.sub, i.orient || "", i.shape || ""].some((v) => v.toLowerCase().includes(q)))
  );

  if (!token) return <AuthScreen onLogin={onLogin} />;

  return (
    <div className="adm-shell">
      <div className="adm">
        <header className="adm-top">
          <div>
            <span className="adm-pill">Catalog Manager</span>
            <h1>MK admin</h1>
          </div>
          <div className="adm-actions">
            <a className="adm-link" href="/">View website</a>
            <button type="button" className="btn ghost" onClick={logout}>Log out</button>
          </div>
        </header>

        <section className="adm-kpis" aria-label="Dashboard summary">
          {[
            ["Total catalog", items.length],
            ["Videos", videoCount],
            ["Photos", photoCount],
            ["Avg. price", `₹${avgPrice}`],
          ].map(([label, value]) => (
            <div className="adm-kpi" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </section>

        <HeroEditor token={token} onExpired={logout} />

        <section className="adm-studio" aria-label="Design editor">
          <form className="adm-form" onSubmit={save}>
            <div className="adm-form-head">
              <h2>{editId ? "Edit design" : "Publish new design"}</h2>
              {editId && <span className="adm-editing-tag">Editing #{editId}</span>}
            </div>

            <div className="adm-fields">
              <label>Type
                <select value={form.type} onChange={changeType}>
                  <option>Videos</option>
                  <option>Photos</option>
                </select>
              </label>

              <label>Category
                <input
                  type="text"
                  list="cat-list"
                  placeholder="Type category…"
                  value={category}
                  onChange={setCategory}
                  required
                />
                <datalist id="cat-list">
                  {(CATEGORIES[form.type] || []).map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
              </label>

              <label>Sub category
                <input
                  type="text"
                  placeholder="Optional sub category…"
                  value={subCategory}
                  onChange={setSubCategory}
                />
              </label>

              <label>Price (₹)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={set("price")}
                  required
                />
              </label>

              <label>Size
                <input
                  type="text"
                  list="size-list"
                  placeholder="e.g. Landscape or 16:9"
                  value={form.orient}
                  onChange={set("orient")}
                  required
                />
                <datalist id="size-list">
                  {SIZES.map(([name, ratio]) => (
                    <option key={name} value={name}>{name} – {ratio}</option>
                  ))}
                </datalist>
              </label>

              <label>Shape
                <input
                  type="text"
                  list="shape-list"
                  placeholder="Optional shape…"
                  value={form.shape}
                  onChange={set("shape")}
                />
                <datalist id="shape-list">
                  {SHAPES.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </label>
            </div>

            <label
              className={`adm-drop${dragOver ? " is-over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) setFile(dropped);
              }}
            >
              <span className="adm-drop-title">
                {file
                  ? file.name
                  : editId
                    ? "Drop a new file to replace (optional)"
                    : "Drop a file here or click to browse"}
              </span>
              <span className="adm-drop-hint">
                {form.type === "Videos" ? "MP4, MOV, WebM" : "JPG, PNG, WebP"}
              </span>
              <input
                type="file"
                accept={form.type === "Videos" ? "video/*" : "image/*"}
                onChange={(e) => {
                  const picked = e.target.files[0];
                  if (picked) setFile(picked);
                  e.target.value = "";
                }}
              />
            </label>

            <div className="adm-form-btns">
              <button className="btn primary" disabled={busy}>
                {busy ? "Working…" : editId ? "Save changes" : "Upload design"}
              </button>
              {editId && (
                <button type="button" className="btn ghost" onClick={reset} disabled={busy}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <aside className="adm-preview" aria-label="Live preview">
            <span className="adm-preview-label">Live preview</span>
            <div className="adm-preview-frame">
              {previewUrl ? (
                form.type === "Videos"
                  ? <video src={previewUrl} controls preload="metadata" />
                  : <img src={previewUrl} alt="Preview" />
              ) : (
                <div className="adm-preview-empty">Select a file to preview</div>
              )}
              <span className="adm-badge">₹{form.price || 0}</span>
            </div>
            <div className="adm-preview-meta">
              <strong>{form.sub || "Untitled"}</strong>
              <span>
                {form.orient || "No size"}
                {form.shape ? ` · ${form.shape}` : ""}
              </span>
            </div>
          </aside>
        </section>

        <p className={`adm-status${msg ? " is-visible" : ""}`} role="status">{msg}</p>

        <div className="adm-toolbar">
          <div className="adm-tabs" role="tablist" aria-label="Filter designs">
            {["All", "Videos", "Photos"].map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={`adm-tab${tab === t ? " is-on" : ""}`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="adm-search"
            placeholder="Search category, shape, size…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search designs"
          />
        </div>

        {loading ? (
          <div className="adm-grid" aria-busy="true">
            {[0, 1, 2, 3].map((n) => <div className="adm-skeleton" key={n} />)}
          </div>
        ) : (
          <div className="adm-grid">
            {visibleItems.length === 0 && <p className="adm-empty">No designs in this view.</p>}
            {visibleItems.map((i, idx) => (
              <article key={i.id} style={{ "--i": Math.min(idx, 10) }}>
                <div className="adm-media">
                  {i.type === "Videos"
                    ? <video src={i.url} controls preload="metadata" />
                    : <img src={i.url} alt={i.sub} loading="lazy" />}
                  <span className="adm-badge">₹{i.price}</span>
                </div>
                <div className="adm-meta">
                  <strong>{i.sub}</strong>
                  <span>
                    {i.type}
                    {i.orient ? ` · ${i.orient}` : ""}
                    {i.shape ? ` · ${i.shape}` : ""}
                  </span>
                </div>
                <div className="adm-card-btns">
                  <button type="button" className="btn" disabled={busy} onClick={() => edit(i)}>
                    Edit
                  </button>
                  <button type="button" className="btn danger" disabled={busy} onClick={() => remove(i.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}