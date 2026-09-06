import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, RotateCcw, Share2 } from "lucide-react";
import { formatValue } from "../utils/format.js";
import { trackEvent } from "../hooks/useAnalytics.js";

const displayValue = (value, unit) => {
  if (!Number.isFinite(value)) return { display: "-", exact: "-", compacted: false };
  return formatValue(value, unit);
};

const sanitizeInput = (raw, max) => {
  if (typeof raw !== "string") return "";
  let cleaned = raw.replace(/[eE+-]/g, "").replace(/[^0-9.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot !== -1) cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
  if (max !== undefined && max !== null) {
    const numeric = Number(cleaned);
    if (Number.isFinite(numeric) && numeric > max) cleaned = String(max);
  }
  return cleaned;
};

const blockNegativeKeys = (event) => {
  if (event.key === "-" || event.key === "+" || event.key === "e" || event.key === "E") {
    event.preventDefault();
  }
};

const resultSizeStyle = (value) => {
  const length = String(value).length;
  if (length >= 19) return { fontSize: "clamp(1.125rem, 5cqw, 1.5rem)" };
  if (length >= 15) return { fontSize: "clamp(1.125rem, 6cqw, 1.75rem)" };
  if (length >= 12) return { fontSize: "clamp(1.125rem, 7cqw, 2.25rem)" };
  return { fontSize: "clamp(1.125rem, 9cqw, 3rem)" };
};

export default function CalculatorTool({ calculator }) {
  const getInitial = () => Object.fromEntries(calculator.fields.map((field) => [field.name, ""]));
  const getExampleValues = () => Object.fromEntries(calculator.fields.map((field) => [field.name, field.value]));
  const [values, setValues] = useState(getInitial);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const lastViewedRef = useRef(null);

  useEffect(() => {
    // Deferred one tick: child effects run before the parent layout's
    // useAnalytics initializes window.gtag on first paint.
    const timer = setTimeout(() => {
      if (lastViewedRef.current === calculator.slug) return;
      lastViewedRef.current = calculator.slug;
      trackEvent("calculator_view", {
        calculator_name: calculator.slug,
        calculator_category: calculator.category,
        page_path: window.location.pathname,
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [calculator]);

  const isReady = useMemo(
    () =>
      calculator.fields.every(
        (field) =>
          field.optional ||
          (values[field.name] !== "" && Number.isFinite(Number(values[field.name])))
      ),
    [calculator.fields, values]
  );

  const exampleResult = useMemo(() => calculator.compute(getExampleValues()), [calculator]);

  const result = useMemo(() => {
    if (!isReady) return exampleResult;
    const numeric = Object.fromEntries(
      Object.entries(values).map(([key, val]) => [key, Number(val)])
    );
    return calculator.compute(numeric);
  }, [calculator, exampleResult, isReady, values]);

  // Fire once per settled complete-input state — the timeout resets on every
  // keystroke so a multi-digit entry produces a single calculation event.
  useEffect(() => {
    if (!isReady) return undefined;
    const timer = setTimeout(() => {
      trackEvent("calculator_calculate", {
        calculator_name: calculator.slug,
        calculator_category: calculator.category,
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [calculator, isReady, values]);

  const handleChange = useCallback((name, raw, max, optional) => {
    const cleaned = sanitizeInput(raw, max);
    setValues((current) => ({ ...current, [name]: cleaned }));
    setTouched((current) => ({ ...current, [name]: true }));
    if (optional) {
      setErrors((current) => ({ ...current, [name]: null }));
    } else if (cleaned === "") {
      setErrors((current) => ({ ...current, [name]: "This field is required" }));
    } else if (isNaN(Number(cleaned))) {
      setErrors((current) => ({ ...current, [name]: "Must be a valid number" }));
    } else {
      setErrors((current) => ({ ...current, [name]: null }));
    }
  }, []);

  const handleReset = useCallback(() => {
    setValues(getInitial());
    setErrors({});
    setTouched({});
    setCopied(false);
    setShared(false);
    setAnnouncement("Calculator inputs cleared.");
    trackEvent("calculator_reset", {
      calculator_name: calculator.slug,
      calculator_category: calculator.category,
    });
  }, [calculator]);

  const handleCopy = async () => {
    let text;
    if (calculator.results) {
      text = `${calculator.title}: ${calculator.results.map((r) => `${r.label}: ${displayValue(result[r.key], r.unit).exact}`).join(" | ")}`;
    } else {
      text = `${calculator.title}: ${displayValue(result, calculator.unit).exact}`;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setAnnouncement("Calculator result copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
      trackEvent("calculator_copy", {
        calculator_name: calculator.slug,
        calculator_category: calculator.category,
      });
    } catch {
      setAnnouncement("Result could not be copied.");
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: calculator.title, text: calculator.description, url });
        setShared(true);
        setAnnouncement("Calculator shared.");
        setTimeout(() => setShared(false), 2000);
        trackEvent("calculator_share", {
          calculator_name: calculator.slug,
          calculator_category: calculator.category,
          method: "native",
        });
      } catch {
        setAnnouncement("Share canceled.");
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setAnnouncement("Calculator link copied to clipboard.");
        setTimeout(() => setShared(false), 2000);
        trackEvent("calculator_share", {
          calculator_name: calculator.slug,
          calculator_category: calculator.category,
          method: "clipboard",
        });
      } catch {
        setAnnouncement("Calculator link could not be copied.");
      }
    }
  };

  return (
    <section className="container-page grid gap-6 py-10 lg:grid-cols-[1.05fr_0.95fr]">
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
      <div className="panel p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-black text-white">Calculator</h2>
          <button
            onClick={handleReset}
            className="button-secondary gap-2"
            aria-label="Reset all fields"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {calculator.fields.map((field) => (
            <div key={field.name}>
              <label htmlFor={field.name} className="grid gap-2 text-sm font-semibold text-slate-200">
                <span>
                  {field.label}
                  {field.optional && <span className="ml-2 text-xs font-normal text-slate-500">(optional)</span>}
                </span>
              </label>
              <input
                id={field.name}
                className={`min-h-12 w-full rounded-md border bg-ink px-3 text-base text-white outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30 ${errors[field.name] ? "border-red-500" : "border-line"}`}
                type="number"
                inputMode="decimal"
                min="0"
                value={values[field.name]}
                placeholder={String(field.value)}
                aria-invalid={!!(touched[field.name] && errors[field.name])}
                aria-describedby={touched[field.name] && errors[field.name] ? `${field.name}-error` : undefined}
                onKeyDown={blockNegativeKeys}
                onChange={(event) => handleChange(field.name, event.target.value, field.max, field.optional)}
              />
              {touched[field.name] && errors[field.name] && (
                <p id={`${field.name}-error`} className="mt-1 text-xs text-red-300" role="alert">
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      <aside className="panel flex flex-col justify-between p-6">
        {!isReady && (
          <p className="mb-4 rounded-md border border-line bg-ink px-3 py-2 text-sm text-slate-300">
            Example result shown. Enter values to calculate your result.
          </p>
        )}
        {calculator.results ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {calculator.results.map((r) => {
              const formatted = displayValue(result[r.key], r.unit);
              return (
                <div key={r.key} className="result-box rounded-lg border border-line bg-ink p-5 sm:p-6">
                  <p className="eyebrow">{r.label}</p>
                  <p className={`mt-4 result-value font-black ${isReady ? "text-white" : "text-slate-400"}`} style={resultSizeStyle(formatted.display)} title={formatted.compacted ? formatted.exact : undefined} aria-live="polite">
                    <span className="sr-only">{isReady ? "Calculated result: " : "Example result: "}</span>
                    {formatted.display}
                  </p>
                  {formatted.compacted && (
                    <p className="result-exact mt-1.5 text-sm text-slate-400">Exact value: {formatted.exact}</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (() => {
          const formatted = displayValue(result, calculator.unit);
          return (
            <div className="result-box min-w-0">
              <p className="eyebrow">{calculator.resultLabel}</p>
              <p className={`mt-4 result-value font-black ${isReady ? "text-white" : "text-slate-400"}`} style={resultSizeStyle(formatted.display)} title={formatted.compacted ? formatted.exact : undefined} aria-live="polite">
                <span className="sr-only">{isReady ? "Calculated result: " : "Example result: "}</span>
                {formatted.display}
              </p>
              {formatted.compacted && (
                <p className="result-exact mt-1.5 text-sm text-slate-400">Exact value: {formatted.exact}</p>
              )}
            </div>
          );
        })()}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={handleCopy}
            disabled={!isReady || (!calculator.results && !Number.isFinite(result))}
            className="button-secondary gap-2 disabled:pointer-events-none disabled:opacity-50"
            aria-label="Copy result to clipboard"
          >
            <Copy size={14} /> {copied ? "Copied!" : "Copy"}
          </button>
          <button
            onClick={handleShare}
            className="button-secondary gap-2"
            aria-label="Share calculator"
          >
            <Share2 size={14} /> {shared ? "Link copied!" : "Share"}
          </button>
        </div>
        <p className="mt-6 rounded-md border border-line bg-ink p-4 font-mono text-sm leading-6 text-slate-300">{calculator.formula}</p>
      </aside>
    </section>
  );
}
