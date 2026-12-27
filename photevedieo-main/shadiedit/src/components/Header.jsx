import { useEffect, useRef, useState } from "react";
import { WHATSAPP, CATEGORIES, ITEMS } from "../data/videos";
import "./Header.css";

const ICONS = { Videos: "🎬", Photos: "🖼️" };
const HOVER_DELAY = 250; // milliseconds before the popup opens

// a category count includes its sub-categories ("Parent > Type")
const total = (main, sub) =>
  ITEMS.filter(
    (i) => i.type === main && (sub === "All" || i.sub === sub || i.sub.startsWith(sub + " > "))
  ).length;

const canHover = () => window.matchMedia("(hover: hover) and (min-width: 901px)").matches;

function SubPopup({ main, parent, active, onPick, onClose }) {
  const [customSub, setCustomSub] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submitCustom = (e) => {
    e.preventDefault();
    const trimmed = customSub.trim();
    if (!trimmed) return;
    onPick(main, `${parent.name} > ${trimmed}`);
  };

  return (
    <div className="mk-overlay" onClick={onClose}>
      <div
        className="mk-popup"
        role="dialog"
        aria-modal="true"
        aria-label={parent.name}
        onClick={(e) => e.stopPropagation()}
        onMouseLeave={() => canHover() && onClose()}
      >
        <div className="mk-popup-head">
          <h3>{parent.name}</h3>
          <button type="button" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="mk-popup-body">
          <button type="button" className="mk-item mk-all" onClick={() => onPick(main, parent.name)}>
            <span>All {parent.name}</span>
            <span className="mk-count">{total(main, parent.name)}</span>
          </button>

          <form className="mk-manual-form" onSubmit={submitCustom}>
            <input
              type="text"
              className="mk-manual-input"
              placeholder="Type sub category…"
              value={customSub}
              onChange={(e) => setCustomSub(e.target.value)}
              aria-label="Type sub category"
            />
            <button type="submit" className="mk-manual-btn">Go</button>
          </form>

          <div className="mk-popup-list">
            {parent.types.map((t) => {
              const full = `${parent.name} > ${t}`;
              return (
                <button
                  type="button"
                  key={t}
                  className={`mk-item ${active?.sub === full ? "mk-selected" : ""}`}
                  onClick={() => onPick(main, full)}
                >
                  <span>{t}</span>
                  <span className="mk-count">{total(main, full)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Header({ active, onSelect }) {
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(null);
  const [popup, setPopup] = useState(null); // { main, parent }
  const [scrolled, setScrolled] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const ref = useRef(null);
  const timer = useRef(null);

  const cancelHover = () => clearTimeout(timer.current);

  const closeAll = () => {
    cancelHover();
    setMenu(null);
    setDrawer(false);
  };

  useEffect(() => cancelHover, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 901px)");
    const outside = (e) => ref.current && !ref.current.contains(e.target) && closeAll();
    const onKey = (e) => e.key === "Escape" && closeAll();
    document.addEventListener("mousedown", outside);
    window.addEventListener("keydown", onKey);
    media.addEventListener("change", closeAll);
    return () => {
      document.removeEventListener("mousedown", outside);
      window.removeEventListener("keydown", onKey);
      media.removeEventListener("change", closeAll);
    };
  }, []);

  const pick = (main, sub) => {
    onSelect({ main, sub });
    closeAll();
    setPopup(null);
    requestAnimationFrame(() =>
      document.getElementById("videos")?.scrollIntoView({ behavior: "smooth" })
    );
  };

  const openPopup = (main, parent) => {
    closeAll();
    setPopup({ main, parent });
  };

  // computer: rest the mouse on a category to open its popup
  const hoverCategory = (main, s) => {
    cancelHover();
    if (s.types && canHover()) timer.current = setTimeout(() => openPopup(main, s), HOVER_DELAY);
  };

  // phone tap or keyboard
  const clickCategory = (main, s) => (s.types ? openPopup(main, s) : pick(main, s.name));

  return (
    <>
      <header ref={ref} className={`mk-header ${scrolled ? "mk-scrolled" : ""}`}>
        <div className="mk-header-bar">
          <a className="mk-brand" href="#top" onClick={closeAll}>
            Mk<b>Edits</b>
          </a>

          <nav className={`mk-nav ${drawer ? "mk-nav-open" : ""}`} aria-label="Main navigation">
            {Object.entries(CATEGORIES).map(([main, subs]) => (
              <div
                key={main}
                className="mk-dropdown"
                onMouseEnter={() => canHover() && setMenu(main)}
                onMouseLeave={() => {
                  if (canHover()) {
                    cancelHover();
                    setMenu(null);
                  }
                }}
              >
                <button
                  type="button"
                  className={`mk-top ${active?.main === main ? "mk-active" : ""}`}
                  aria-expanded={menu === main}
                  onClick={() => setMenu(!canHover() && menu === main ? null : main)}
                >
                  <span className="mk-icon">{ICONS[main]}</span>
                  <span>{main}</span>
                  <span className={`mk-chevron ${menu === main ? "mk-rotate" : ""}`} aria-hidden="true">▾</span>
                </button>

                {menu === main && (
                  <div className="mk-panel">
                    <button
                      type="button"
                      className={`mk-item mk-all ${active?.main === main && active?.sub === "All" ? "mk-selected" : ""}`}
                      onClick={() => pick(main, "All")}
                    >
                      <span>All {main}</span>
                      <span className="mk-count">{total(main, "All")}</span>
                    </button>

                    <form
                      className="mk-manual-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = customCategory.trim();
                        if (!trimmed) return;
                        pick(main, trimmed);
                        setCustomCategory("");
                      }}
                    >
                      <input
                        type="text"
                        className="mk-manual-input"
                        placeholder={`Type ${main.toLowerCase()} category…`}
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        aria-label={`Type ${main} category`}
                      />
                      <button type="submit" className="mk-manual-btn">Go</button>
                    </form>

                    <div className="mk-items">
                      {subs.map((s) => (
                        <button
                          type="button"
                          key={s.name}
                          className={`mk-item ${
                            active?.main === main && active?.sub.split(" > ")[0] === s.name ? "mk-selected" : ""
                          }`}
                          aria-haspopup={s.types ? "dialog" : undefined}
                          onMouseEnter={() => hoverCategory(main, s)}
                          onMouseLeave={cancelHover}
                          onClick={() => clickCategory(main, s)}
                        >
                          <span>
                            {s.name} {s.types && "▸"}
                            {s.title && <small>{s.title}</small>}
                          </span>
                          <span className="mk-count">{total(main, s.name)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            <a className="mk-whatsapp" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
              💬 Order on WhatsApp
            </a>
          </nav>

          <button
            type="button"
            className={`mk-burger ${drawer ? "mk-burger-open" : ""}`}
            aria-label={drawer ? "Close menu" : "Open menu"}
            aria-expanded={drawer}
            onClick={() => {
              setDrawer(!drawer);
              setMenu(null);
            }}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {popup && (
        <SubPopup
          main={popup.main}
          parent={popup.parent}
          active={active}
          onPick={pick}
          onClose={() => setPopup(null)}
        />
      )}
    </>
  );
}