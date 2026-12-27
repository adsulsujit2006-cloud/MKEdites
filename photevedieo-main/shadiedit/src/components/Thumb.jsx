export default function Thumb({ video, badge }) {
  const t = video.theme;

  if (video.image) {
    return (
      <div
        className="thumb"
        style={{ background: `url("${video.image}") center/contain no-repeat #111` }}
      >
        {badge && <span className="badge">{video.orient}</span>}
      </div>
    );
  }

  return (
    <div
      className="thumb"
      style={{
        background: video.image ? `url(${video.image}) center/cover` : t.bg,
        color: t.fg,
      }}
    >
      <span className="orn" />
      <span
        className="dot"
        style={{ background: t.dot, left: -12, top: -12 }}
      />
      <span
        className="dot"
        style={{
          background: t.dot,
          right: -12,
          bottom: -12,
          width: 56,
          height: 56,
        }}
      />
      <div className="t">{t.title}</div>
      {badge && <span className="badge">{video.orient}</span>}
    </div>
  );
}