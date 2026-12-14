import { useEffect, useRef } from "react";

const STREAM_URL = "https://stream.mux.com/tLkHO1qZoaaQOUeVWo8hEBeGQfySP02EPS02BmnNFyXys.m3u8";
const HLS_SCRIPT_URL = "https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js";

export default function HeroVideoBackground() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    let hls;
    let cancelled = false;

    const startHls = () => {
      const Hls = window.Hls;
      if (cancelled || !Hls?.isSupported()) return;
      hls = new Hls({ enableWorker: false });
      hls.loadSource(STREAM_URL);
      hls.attachMedia(video);
    };

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = STREAM_URL;
    } else if (window.Hls) {
      startHls();
    } else {
      let script = document.querySelector('script[data-calciocalc-hls="true"]');
      if (!script) {
        script = document.createElement("script");
        script.src = HLS_SCRIPT_URL;
        script.async = true;
        script.dataset.calciocalcHls = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", startHls, { once: true });
    }

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, []);

  return (
    <div className="home-hero-media" aria-hidden="true">
      <video ref={videoRef} autoPlay muted loop playsInline tabIndex={-1} />
      <div className="home-hero-shade home-hero-shade-left" />
      <div className="home-hero-shade home-hero-shade-bottom" />
    </div>
  );
}

