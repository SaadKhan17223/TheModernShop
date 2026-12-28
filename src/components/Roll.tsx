import { useEffect, useRef } from "react";
import { money } from "../catalog";
import { still } from "../motion";

/** An amount that counts to its new value, so the shopper notices it changed. */
export function Roll({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null), shown = useRef(value);
  useEffect(() => {
    const from = shown.current, t0 = performance.now(); let raf = 0;
    const step = (t: number) => { const k = still() ? 1 : Math.min(1, (t - t0) / 380), v = from + (value - from) * (1 - (1 - k) ** 3); shown.current = v; if (el.current) el.current.textContent = money(v); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span ref={el}>{money(shown.current)}</span>;
}
