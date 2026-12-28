import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { money, photo, type Product } from "../catalog";
import { startDrag, useDrag } from "../drag";
import { usePhone } from "../phone";
import { carry, fly } from "../motion";
import { go } from "../router";
import { useShop } from "../store";
import { useJustAdded } from "./bits";
import { Icon } from "./Icon";

function TicketAdd({ p }: { p: Product }) {
  const add = useShop((s) => s.add), have = useShop((s) => s.items.filter((i) => i.pid === p.id).length), [done, mark] = useJustAdded();
  return <button type="button" data-tap className={"ticket-add" + (done ? " done-add" : "")} aria-label={`Add ${p.name} to basket`} onClick={(e) => { const img = e.currentTarget.closest(".slot")?.querySelector("img"); fly(img); if (add(p.id)) mark(); }}><Icon n={done ? "check" : "plus"} s={17} /><span>{done ? "Added" : "Add"}</span>{have > 0 && !done && <i className="have-dot" key={have}>{have}</i>}</button>;
}

/**
 * The endless shelf. Sideways drag scrolls it, a downward drag (or press and hold) picks a product up.
 * Only the products on screen exist in the page, so it stays light with thousands of products.
 */
export function Shelf({ products, title, onPeek }: { products: Product[]; title: string; onPeek: (p: Product) => void }) {
  const phone = usePhone();
  const track = useRef<HTMLDivElement>(null), [box, setBox] = useState({ w: 0, h: 0 }), [first, setFirst] = useState(0), [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const n = products.length, gap = Math.round(Math.max(box.w < 560 ? 136 : 150, Math.min(205, box.w / (box.w < 560 ? 2.3 : 6.2)))), loop = n > 1; // short lists repeat, so every category keeps moving
  const m = useRef({ pos: 0, v: 0, to: null as number | null, down: false, hover: false, focus: false, rest: 0, paused }), raf = useRef(0), idx = useRef(0);
  const [fresh, setFresh] = useState(true), dragging = useDrag((s) => s.drag);
  m.current.paused = paused;

  useLayoutEffect(() => { const el = track.current!, ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); setBox({ w: el.clientWidth, h: el.clientHeight }); return () => ro.disconnect(); }, []);
  useEffect(() => { const s = m.current; s.pos = 0.5 - box.w / gap / 2; s.v = 0; s.to = null; idx.current = Math.floor(s.pos) - 1; setFirst(idx.current); }, [products, box.w > 0]); // eslint-disable-line -- starts with the first product in the middle

  const open = useRef((_: string) => {}); open.current = (pid) => { const p = products.find((x) => x.id === pid); if (phone && p) onPeek(p); else { carry([...track.current!.querySelectorAll(`[data-pid="${pid}"] img`)].find((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })); go(`/p/${pid}`); } };
  // Products step onto the shelf when the shop opens and whenever the filter changes, never while scrolling.
  useEffect(() => { let id = 0; const enter = () => { setFresh(false); requestAnimationFrame(() => { setFresh(true); clearTimeout(id); id = window.setTimeout(() => setFresh(false), 900); }); }; enter(); addEventListener("shop-open", enter); return () => { clearTimeout(id); removeEventListener("shop-open", enter); }; }, [products]);
  const range = loop ? Math.ceil(box.w / gap) + 3 : n;
  const paint = useCallback(() => {
    const s = m.current, el = track.current; if (!el) return;
    el.querySelectorAll<HTMLElement>("[data-i]").forEach((c) => { const x = loop ? (Number(c.dataset.i) - s.pos) * gap : box.w / 2 - (n * gap) / 2 + Number(c.dataset.i) * gap; c.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; });
    const f = loop ? Math.floor(s.pos) - 1 : 0; if (f !== idx.current) { idx.current = f; setFirst(f); }
  }, [gap, loop, n, box.w]);
  useLayoutEffect(paint);

  useEffect(() => {
    if (!loop) return; let last = performance.now();
    const step = (t: number) => {
      const s = m.current, dt = Math.min(0.05, (t - last) / 1000); last = t; const was = s.pos;
      if (!s.down && !document.hidden) {
        if (s.to !== null) { s.pos += (s.to - s.pos) * (1 - Math.exp(-dt * 7)); if (Math.abs(s.to - s.pos) < 0.002) { s.pos = s.to; s.to = null; } }
        else if (Math.abs(s.v) > 0.02) { s.pos += s.v * dt; s.v *= Math.exp(-dt * 2.6); }
        else if (!s.paused && !s.hover && !s.focus && t > s.rest && !useDrag.getState().drag) s.pos += dt * 0.2;
      }
      if (s.pos !== was) paint(); raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step); return () => cancelAnimationFrame(raf.current);
  }, [loop, paint]);

  useEffect(() => {
    const el = track.current!; let start: { x: number; y: number; pos: number; id: number; item: HTMLElement | null; how: "" | "scroll" | "page" | "pick"; type: string } | null = null, hist: { x: number; t: number }[] = [], hold = 0, tapped = "";
    // Open on click, not pointerup: otherwise the click that follows a touch lands on the sheet and closes it.
    const click = () => { if (tapped) { const pid = tapped; tapped = ""; open.current(pid); } };
    const centred = (x: number) => { const o = box.w / gap / 2 - 0.5; return Math.round(x + o) - o; };
    const pick = (e: PointerEvent) => { if (!start?.item) return; start.how = "pick"; m.current.down = false; const im = start.item.querySelector("img"); startDrag(e, start.item.dataset.pid!, null, im?.getBoundingClientRect().width ?? 110); };
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as HTMLElement).closest("[data-tap]")) return;
      tapped = ""; start = { x: e.clientX, y: e.clientY, pos: m.current.pos, id: e.pointerId, item: (e.target as HTMLElement).closest<HTMLElement>("[data-pick]"), how: "", type: e.pointerType }; hist = [{ x: e.clientX, t: performance.now() }]; m.current.down = true; m.current.to = null; m.current.v = 0;
      clearTimeout(hold); hold = window.setTimeout(() => { if (start && !start.how && start.item) { navigator.vibrate?.(12); pick(e); } }, 380);
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id || start.how === "pick") return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!start.how) {
        if (Math.hypot(dx, dy) < 7) return; clearTimeout(hold);
        if (Math.abs(dy) > Math.abs(dx) * 0.9 && start.item && (dy > 0 || start.type === "mouse")) { pick(e); return; }
        start.how = Math.abs(dy) > Math.abs(dx) ? "page" : "scroll"; try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      }
      if (start.how === "page") return; // an upward swipe does nothing: the shop floor never scrolls
      if (loop) { m.current.pos = start.pos - dx / gap; hist.push({ x: e.clientX, t: performance.now() }); hist = hist.slice(-6); paint(); }
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return; clearTimeout(hold); m.current.down = false; const touch = start.type !== "mouse"; if (touch) m.current.rest = performance.now() + 6000; // hold still while someone is choosing
      if (start.how === "scroll" && loop) { const a = hist[0], b = hist[hist.length - 1], dt = (performance.now() - a.t) / 1000; m.current.v = dt > 0 && dt < 0.25 ? Math.max(-14, Math.min(14, -(b.x - a.x) / gap / dt)) : 0; if (touch) { m.current.to = centred(m.current.pos + m.current.v / 3); m.current.v = 0; } }
      if (!start.how && e.type === "pointerup" && start.item) tapped = start.item.dataset.pid!;
      start = null;
    };
    const wheel = (e: WheelEvent) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (d && loop) { e.preventDefault(); m.current.to = null; m.current.v = 0; m.current.pos += d / gap; paint(); } };
    el.addEventListener("click", click); el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); el.addEventListener("wheel", wheel, { passive: false });
    return () => { clearTimeout(hold); el.removeEventListener("click", click); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); el.removeEventListener("wheel", wheel); };
  }, [gap, loop, paint]);

  const step = (d: number) => { const s = m.current; s.v = 0; s.to = Math.round((s.to ?? s.pos) + box.w / gap / 2 - 0.5) - box.w / gap / 2 + 0.5 + d; };
  const slots = useMemo(() => Array.from({ length: Math.max(0, range) }, (_, k) => (loop ? first + k : k)), [first, range, loop]);
  const tall = Math.max(60, box.h - (phone ? 112 : 84));
  return (
    <div className="shelf" role="group" aria-roledescription="carousel" aria-label={title}>
      <div className={"shelf-track" + (fresh ? " fresh" : "") + (dragging && !dragging.uid ? " busy" : "")} ref={track}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") m.current.hover = true; }} onPointerLeave={() => { m.current.hover = false; }}
        onFocus={(e) => { m.current.focus = e.target.matches(":focus-visible"); }} onBlur={() => { m.current.focus = false; }}
        onKeyDown={(e) => { if (loop && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } }}>
        {box.w > 0 && n > 0 && slots.map((i, order) => {
          const p = products[((i % n) + n) % n], k = 0.6 + 0.4 * Math.min(1, Math.max(0, (p.size - 6) / 45)) ** 0.6, w = Math.min(gap * 0.84, tall * k * p.ratio, gap * 0.95 * k * Math.max(1, p.ratio ** 0.3)), h = w / p.ratio;
          return (
            <div className="slot" key={i} data-i={i} style={{ width: gap, "--n": order } as CSSProperties}>
              <button type="button" className="slot-item" data-pick data-pid={p.id} aria-label={`${p.name}, ${money(p.price)}. Open details`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open.current(p.id); } }}>
                <img src={photo(p.id)} alt="" width={Math.round(w)} height={Math.round(h)} draggable={false} decoding="async" />
              </button>
              <div className="ticket"><span className="ticket-name" title={p.name}>{p.name}</span><span className="ticket-row"><b>{money(p.price)}</b>
                <TicketAdd p={p} /></span></div>
            </div>
          );
        })}
      </div>
      {loop && <div className="shelf-ctl">
        <button type="button" onClick={() => step(-Math.max(1, Math.floor(box.w / gap) - 1))} aria-label="Scroll shelf left"><Icon n="left" /></button>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Let the shelf move" : "Stop the shelf moving"}><Icon n={paused ? "play" : "pause"} s={18} /></button>
        <button type="button" onClick={() => step(Math.max(1, Math.floor(box.w / gap) - 1))} aria-label="Scroll shelf right"><Icon n="right" /></button>
      </div>}
    </div>
  );
}
