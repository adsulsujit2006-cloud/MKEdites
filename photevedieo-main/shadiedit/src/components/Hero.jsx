import { useEffect, useMemo, useState } from "react";

// shown until you save your own content in the admin panel
export const DEFAULT_HERO = {
  slides: [
    {
      blessing: "॥ शुभमंगल सावधान ॥",
      title: "तुमचं लग्न, आमची कला",
      text: "लग्नाची खास व्हिडिओ आमंत्रण पत्रिका — WhatsApp वर शेअर करायला तयार.",
    },
    {
      blessing: "॥ प्रेमाचा सुंदर प्रवास ॥",
      title: "तुमची प्रेमकहाणी, आमची कला",
      text: "प्री-वेडिंग आणि सेव्ह द डेट व्हिडिओ — तुमच्या खास क्षणांची सुरुवात.",
    },
    {
      blessing: "॥ वाढदिवसाच्या हार्दिक शुभेच्छा ॥",
      title: "तुमचा वाढदिवस, आमची कला",
      text: "वाढदिवसाचे व्हिडिओ आमंत्रण आणि पोस्टर — WhatsApp वर शेअर करायला तयार.",
    },
    {
      blessing: "॥ शुभारंभ ॥",
      title: "तुमच्या दुकानाचा शुभारंभ, आमची कला",
      text: "दुकान उद्घाटनाची आमंत्रण पत्रिका आणि पोस्टर — WhatsApp वर शेअर करायला तयार.",
    },
  ],
  trust: [
    { value: "२,९२२+", label: "आनंदी ग्राहक" },
    { value: "१२ तासांत", label: "डिलिव्हरी" },
    { value: "२४×७", label: "WhatsApp सपोर्ट" },
  ],
};

const DELAY = 5500;

function Petals() {
  const items = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: (i * 7.3) % 100,
        dur: 6 + ((i * 1.7) % 6),
        delay: (i * 0.9) % 7,
        scale: 0.6 + (i % 4) * 0.25,
      })),
    []
  );

  return items.map((p, i) => (
    <span
      key={i}
      className="petal"
      aria-hidden="true"
      style={{
        left: p.left + "%",
        width: 26 * p.scale,
        height: 38 * p.scale,
        animationDuration: p.dur + "s",
        animationDelay: "-" + p.delay + "s",
      }}
    />
  ));
}

export default function Hero() {
  const [content, setContent] = useState(DEFAULT_HERO);
  const [s, setS] = useState({ idx: 0, prev: -1 });
  const [paused, setPaused] = useState(false);
  const { slides, trust } = content;

  useEffect(() => {
    fetch("/api/hero")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setContent(data);
        setS({ idx: 0, prev: -1 });
      })
      .catch(console.error);
  }, []);

  const go = (n) => setS((cur) => (n === cur.idx ? cur : { idx: n, prev: cur.idx }));

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (paused || reduce || slides.length < 2) return;
    const t = setInterval(
      () => setS((cur) => ({ idx: (cur.idx + 1) % slides.length, prev: cur.idx })),
      DELAY
    );
    return () => clearInterval(t);
  }, [paused, slides.length]);

  return (
    <section
      className="hero"
      id="top"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Petals />

      <div className="hero-slides" aria-live="polite">
        {slides.map((sl, i) => (
          <div
            key={i}
            className={"slide" + (i === s.idx ? " on" : i === s.prev ? " out" : "")}
            aria-hidden={i !== s.idx}
            lang="mr"
          >
            <span className="blessing">{sl.blessing}</span>
            <h1>{sl.title}</h1>
            <p>{sl.text}</p>
          </div>
        ))}
      </div>

      <div className="dots" role="group" aria-label="Hero slides">
        {slides.map((sl, i) => (
          <button
            key={i}
            className={"dot-btn" + (i === s.idx ? " on" : "")}
            aria-label={`Slide ${i + 1}`}
            aria-current={i === s.idx}
            onClick={() => go(i)}
          />
        ))}
      </div>

      <div className="trust" lang="mr">
        {trust.map((t, i) => (
          <span key={i}>
            <em>{t.value}</em> {t.label}
          </span>
        ))}
      </div>
    </section>
  );
}