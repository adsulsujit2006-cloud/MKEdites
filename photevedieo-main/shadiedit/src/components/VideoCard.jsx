import { useState } from "react";
import Thumb from "./Thumb";
import { WHATSAPP } from "../data/videos";

export default function VideoCard({ video, onWatch }) {
  const [copied, setCopied] = useState(false);
  const link = window.location.href.split("#")[0] + "#design-" + video.id;
  const msg = encodeURIComponent(`Hi! I want to order Design ${video.n} (₹${video.price}) wedding invitation video.`);

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <article className="card" id={"design-" + video.id}>
      <Thumb video={video} badge />
      <div className="meta">
        <div className="row">
          <div>
            <div className="dn">DESIGN {video.n}</div>
            <div className="price">₹{video.price}</div>
          </div>
          <button className={"copy" + (copied ? " ok" : "")} onClick={copy}
            aria-label="Copy link to this design" title={copied ? "Copied" : "Copy link"}>
            {copied ? "✓" : "🔗"}
          </button>
        </div>
        <div className="btns">
          <button className="btn" onClick={() => onWatch(video)}>▶ Watch</button>
          <a className="btn wa" href={`https://wa.me/${WHATSAPP}?text=${msg}`} target="_blank" rel="noopener noreferrer">
            Order Now
          </a>
        </div>
      </div>
    </article>
  );
}
