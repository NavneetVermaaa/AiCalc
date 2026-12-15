import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// Safe GA4 event sender — no-ops until the gtag queue exists (initialized in
// production by useAnalytics below, so local dev stays analytics-free).
export function trackEvent(name, params = {}) {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", name, params);
}

export default function useAnalytics() {
  const { pathname, search } = useLocation();
  const lastPageViewRef = useRef(null);

  useEffect(() => {
    const gaId = import.meta.env.VITE_GA_MEASUREMENT_ID;
    if (!gaId || !import.meta.env.PROD) return;

    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };

      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(script);

      window.gtag("js", new Date());
      window.gtag("config", gaId, { send_page_view: false });
    }

    // Strict Mode can replay effects on mount; suppress duplicate views of the
    // same route while preserving subsequent client-side navigation events.
    const pageViewKey = `${pathname}${search}`;
    if (lastPageViewRef.current === pageViewKey) return;
    lastPageViewRef.current = pageViewKey;

    window.gtag("event", "page_view", {
      page_path: pageViewKey,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname, search]);
}
