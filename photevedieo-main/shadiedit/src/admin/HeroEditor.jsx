import { useEffect, useState } from "react";

const EMPTY = {
  slides: [{ blessing: "", title: "", text: "" }],
  trust: [
    { value: "", label: "" },
    { value: "", label: "" },
    { value: "", label: "" },
  ],
};

export default function HeroEditor({ token, onExpired }) {
  const [open, setOpen] = useState(false); // section is hidden at first
  const [hero, setHero] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/hero")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load slider text. Check hero.js and server.js");
        return res.json();
      })
      .then((data) => setHero(data || EMPTY))
      .catch((e) => setMsg(e.message));
  }, []);

  const change = (list, index, key, value) =>
    setHero({ ...hero, [list]: hero[list].map((x, i) => (i === index ? { ...x, [key]: value } : x)) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("Saving…");
    try {
      const res = await fetch("/api/hero", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(hero),
      });
      const out = await res.json().catch(() => ({}));
      if (res.status === 401) return onExpired();
      if (!res.ok) throw new Error(out.error || "Cannot reach the server");
      setMsg("Saved. Refresh the website to see it");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (list, i, key, label, max) => (
    <label style={{ display: "grid", gap: 4, marginBottom: 8 }}>{label}
      <input value={hero[list][i][key]} maxLength={max} required
        onChange={(e) => change(list, i, key, e.target.value)}
        style={{ font: "inherit", padding: 10, width: "100%", boxSizing: "border-box" }} />
    </label>
  );

  return (
    <div style={{ marginBottom: 24 }}>
      <button type="button" className="btn primary" aria-expanded={open}
        onClick={() => setOpen(!open)} style={{ marginBottom: 12 }}>
        {open ? "Close slider text ▴" : "Edit slider text ▾"}
      </button>

      {open && !hero && <p role="status">{msg || "Loading slider text…"}</p>}

      {open && hero && (
        <form className="adm-form" onSubmit={save} style={{ display: "block" }}>
          <h2>Website slider text</h2>

          {hero.slides.map((_, i) => (
            <fieldset key={i} style={{ marginBottom: 12, borderRadius: 10 }}>
              <legend>Slide {i + 1}</legend>
              {field("slides", i, "blessing", "Blessing", 100)}
              {field("slides", i, "title", "Title", 150)}
              {field("slides", i, "text", "Description", 300)}
              {hero.slides.length > 1 && (
                <button type="button" className="btn danger"
                  onClick={() => setHero({ ...hero, slides: hero.slides.filter((_, n) => n !== i) })}>
                  Remove slide
                </button>
              )}
            </fieldset>
          ))}
          {hero.slides.length < 8 && (
            <button type="button" className="btn ghost"
              onClick={() => setHero({ ...hero, slides: [...hero.slides, { ...EMPTY.slides[0] }] })}>
              Add slide
            </button>
          )}

          <h3>Highlights</h3>
          {hero.trust.map((_, i) => (
            <div key={i}>
              {field("trust", i, "value", `Number ${i + 1}`, 30)}
              {field("trust", i, "label", `Label ${i + 1}`, 60)}
            </div>
          ))}

          <button className="btn primary" disabled={busy}>Save slider text</button>
          <p role="status">{msg}</p>
        </form>
      )}
    </div>
  );
}