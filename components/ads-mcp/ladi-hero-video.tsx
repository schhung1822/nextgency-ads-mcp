"use client";

import { useRef, useState } from "react";

/** Video demo ở hero: tự chạy tắt tiếng, bấm "Xem có tiếng" để phát lại từ đầu có tiếng. */
export function LadiHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [heard, setHeard] = useState(false);

  function hear() {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.currentTime = 0;
    v.play().catch(() => {});
    setHeard(true);
  }

  function mute() {
    if (ref.current) ref.current.muted = true;
    setHeard(false);
  }

  return (
    <div className="vid">
      <video ref={ref} src="/ads-ai/demo-teal.mp4" poster="/ads-ai/demo-poster-teal.jpg" autoPlay muted loop playsInline preload="metadata" />
      {heard ? (
        <button type="button" className="snd" onClick={mute}>Tắt tiếng</button>
      ) : (
        <button type="button" className="play" onClick={hear} aria-label="Xem có tiếng">
          <span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg></span>
          Xem có tiếng
        </button>
      )}
    </div>
  );
}
