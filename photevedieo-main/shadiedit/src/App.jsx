import { useEffect, useState } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import VideoCard from "./components/VideoCard";
import Modal from "./components/Modal";
import { ITEMS, CATEGORIES, WHATSAPP } from "./data/videos";

const SIZES = [
  "Landscape", "Portrait", "Square", "Vertical Feed", "Classic Landscape",
  "Classic Portrait", "Photography", "Ultrawide", "Cinematic Widescreen", "Panoramic",
];
const SHAPES = [
  "Organic Shapes", "Fluid Blobs", "Abstract Shapes", "Wave Shapes", "3D Shapes",
  "Chrome Shapes", "Liquid Shapes", "Starburst Shapes", "Gradient Shapes", "Spiral Shapes",
  "Retro Geometric Shapes", "Hand-Drawn Shapes", "Asymmetrical Shapes", "Floating Shapes",
  "Rounded Geometric Shapes",
];
const VISIBLE = 3; // categories shown next to "All"

// a parent category also includes its sub-categories ("Parent > Type")
const matches = (item, sub) =>
  sub === "All" || item.sub === sub || item.sub.startsWith(sub + " > ");

const STYLES = `
.cp { position: fixed; inset: 0; z-index: 10001; display: flex; align-items: center; justify-content: center;
  padding: 16px; background: rgba(20,16,10,.6); animation: cp-fade .25s ease both; }
.cp-box { width: min(760px, 100%); max-height: 85vh; max-height: 85dvh; display: flex; flex-direction: column;
  background: #fff; border-top: 4px solid #b98a14; border-radius: 16px; animation: cp-up .35s ease both; }
.cp-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 4px 16px; }
.cp-head h3 { font-size: 1.1rem; }
.cp-head button { width: 44px; height: 44px; border: 0; background: none; font-size: 1.2rem; cursor: pointer; }
.cp-list { overflow-y: auto; overscroll-behavior: contain; display: grid; gap: 10px;
  padding: 4px 16px calc(16px + env(safe-area-inset-bottom, 0px));
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.cp-item { display: flex; justify-content: space-between; align-items: center; gap: 6px; min-height: 48px;
  padding: 10px 12px; font: inherit; text-align: left; background: #fff; border: 1px solid #d3d6d9;
  border-radius: 10px; cursor: pointer; }
.cp-item:active { transform: scale(.96); }
.cp-item.on { background: #e0b12f; border-color: #8a6410; }
.filters { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 18px 0; }
.filters select { font: inherit; max-width: 100%; padding: 11px 14px; background: #fff;
  border: 1px solid #d3d6d9; border-radius: 10px; }
@keyframes cp-fade { from { opacity: 0; } }
@keyframes cp-up { from { opacity: 0; transform: translateY(24px); } }
@media (max-width: 600px) {
  .cp { align-items: flex-end; padding: 0; }
  .cp-box { border-radius: 20px 20px 0 0; }
  .cp-list { grid-template-columns: 1fr 1fr; gap: 8px; }
  .cp-item { font-size: .85rem; }
  main.wrap { padding: 0 12px; }
  main.wrap h2 { font-size: 1.6rem; }
  main.wrap .chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  main.wrap .chip { min-height: 44px; padding: 8px 12px; font-size: .9rem; }
  main.wrap .filters select { width: 100%; }
  main.wrap .grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
}
@media (max-width: 340px) { .cp-list { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .cp, .cp-box { animation: none; } }
`;

function Popup({ title, options, selected, countOf, onPick, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="cp" onClick={onClose}>
      <div className="cp-box" role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}>
        <div className="cp-head">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="cp-list">
          {options.map(([value, label]) => (
            <button type="button" key={value} className={"cp-item" + (value === selected ? " on" : "")}
              onClick={() => onPick(value)}>
              <span>{label}</span>
              <small>{countOf(value)}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [active, setActive] = useState({ main: "Videos", sub: "All" });
  const [size, setSize] = useState("All");
  const [shape, setShape] = useState("");
  const [watch, setWatch] = useState(null);
  const [popup, setPopup] = useState(null); // "All", a parent name, or null

  const pool = ITEMS.filter((v) => v.type === active.main && matches(v, active.sub));
  const byShape = pool.filter((v) => !shape || v.shape === shape);
  const shown = byShape.filter((v) => size === "All" || v.orient === size);
  const sizeCount = (k) => byShape.filter((v) => k === "All" || v.orient === k).length;
  const subCount = (s) => ITEMS.filter((v) => v.type === active.main && matches(v, s)).length;

  const categories = CATEGORIES[active.main];
  const [parent, type] = active.sub.split(" > ");
  const names = categories.map((c) => c.name);
  const chips = names.slice(0, VISIBLE);
  if (parent !== "All" && !chips.includes(parent)) chips.push(parent);
  const typesOf = (name) => categories.find((c) => c.name === name)?.types;

  // change category and reset both filters
  const select = (next) => {
    setActive(next);
    setSize("All");
    setShape("");
    setPopup(null);
  };
  const pick = (sub) => select({ main: active.main, sub });

  // categories with sub-categories open a second popup
  const openCategory = (name) => (typesOf(name) ? setPopup(name) : pick(name));

  const popupOptions =
    popup === "All"
      ? [["All", `All ${active.main}`], ...names.map((n) => [n, typesOf(n) ? `${n} ▸` : n])]
      : popup
        ? [[popup, `All ${popup}`], ...typesOf(popup).map((t) => [`${popup} > ${t}`, t])]
        : [];

  return (
    <>
      <style>{STYLES}</style>
      <Header active={active} onSelect={select} />
      <Hero />

      <main className="wrap" id="videos">
        <h2>
          {type || parent} <span>{active.main}</span>
        </h2>

        <div className="chips" role="group" aria-label={`${active.main} categories`}>
          {["All", ...chips].map((s) => (
            <button type="button" key={s} className={"chip" + (parent === s ? " on" : "")}
              aria-pressed={parent === s}
              onClick={() => (s === "All" ? setPopup("All") : openCategory(s))}>
              {s}
              <small>{subCount(s)}</small>
              {(s === "All" || typesOf(s)) && <span aria-hidden="true"> ▾</span>}
            </button>
          ))}
        </div>

        <div className="filters">
          <select aria-label="Size" value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="All">All sizes ({sizeCount("All")})</option>
            {SIZES.map((s) => <option key={s} value={s}>{s} ({sizeCount(s)})</option>)}
          </select>
          <select aria-label="Shape" value={shape} onChange={(e) => setShape(e.target.value)}>
            <option value="">All shapes</option>
            {SHAPES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        <div className="grid">
          {shown.length
            ? shown.map((v) => <VideoCard key={v.id} video={v} onWatch={setWatch} />)
            : <div className="empty">Nothing in this category yet.</div>}
        </div>
      </main>

      <footer>© 2026 MKEdits · Made for your big day</footer>
      <a className="wafab" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">💬</a>

      {popup && (
        <Popup key={popup}
          title={popup === "All" ? "Choose a category" : popup}
          options={popupOptions}
          selected={popup === "All" ? parent : active.sub}
          countOf={subCount}
          onPick={popup === "All" ? openCategory : pick}
          onClose={() => setPopup(null)} />
      )}
      {watch && <Modal video={watch} onClose={() => setWatch(null)} />}
    </>
  );
}