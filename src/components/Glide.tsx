import { useLayoutEffect, useRef, type HTMLAttributes } from "react";

/** A group of choices whose highlight slides to the chosen one instead of jumping. */
export function Glide({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const box = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null), placed = useRef(false);
  const place = () => {
    const el = box.current, b = bar.current; if (!el || !b) return;
    const on = el.querySelector<HTMLElement>(":scope > :is([aria-selected=true], [aria-checked=true], [aria-pressed=true])");
    if (!on) { b.style.opacity = "0"; placed.current = false; return; }
    if (!placed.current) b.style.transition = "none";
    b.style.opacity = "1"; b.style.width = `${on.offsetWidth}px`; b.style.height = `${on.offsetHeight}px`; b.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    if (!placed.current) { void b.offsetWidth; b.style.transition = ""; placed.current = true; }
  };
  useLayoutEffect(place);
  useLayoutEffect(() => { const ro = new ResizeObserver(place); ro.observe(box.current!); document.fonts.ready.then(place); return () => ro.disconnect(); }, []);
  return <div {...rest} className={`glide ${className}`} ref={box}><span className="glide-bar" ref={bar} aria-hidden="true" />{children}</div>;
}
