import { useEffect } from "react";
import { WHATSAPP } from "../data/videos";

export default function Modal({ video, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const msg = encodeURIComponent(
    `Hi! I want to order Design ${video.n} (₹${video.price}) wedding invitation video.`
  );

  return (
    <div
      className="modal"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Design ${video.n} preview`}
    >
      <div className="mbox" onClick={(e) => e.stopPropagation()}>
        {video.type === "Videos" ? (
          <video
            src={video.url}
            poster={video.image}
            controls
            autoPlay
            playsInline
            style={{ width: "100%", maxHeight: "70vh" }}
          />
        ) : (
          <img
            src={video.url}
            alt={`Design ${video.n}`}
            style={{ width: "100%", maxHeight: "70vh", objectFit: "contain" }}
          />
        )}

        <div className="mfoot">
          <div>
            <div className="dn">
              DESIGN {video.n} · {video.orient}
            </div>
            <div className="price">₹{video.price}</div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button type="button" className="x" onClick={onClose}>
              Close
            </button>
            <a
              className="btn wa"
              href={`https://wa.me/${WHATSAPP}?text=${msg}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Order on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}