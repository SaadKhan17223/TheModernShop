import { useEffect, useMemo, useRef, useState } from "react";
import { byId } from "../catalog";
import { isBouquet } from "../config/basket";
import { arrange, type Item } from "../basket3d/layout";
import { BasketStage } from "../basket3d/stage";
import { live, startDrag } from "../drag";
import { hexOf, useShop, type Look } from "../store";
import { Icon } from "./Icon";

/** The 3D basket. With `interactive` the shopper can pick products up, move them, drag them out and turn the basket. */
export default function BasketCanvas({ items, look, interactive = false, onReady }: { items: Item[]; look: Look; interactive?: boolean; onReady?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<BasketStage | null>(null), bar = useRef<HTMLDivElement>(null), [failed, setFailed] = useState(false);
  const selected = useShop((s) => (interactive ? s.selected : null)), select = useShop((s) => s.select), tweak = useShop((s) => s.tweak), remove = useShop((s) => s.remove);
  const placed = useMemo(() => arrange(items, look), [items, look]), firstRun = useRef(true);

  useEffect(() => {
    let s: BasketStage; try { s = new BasketStage(canvas.current!); } catch { setFailed(true); onReady?.(); return; }
    stage.current = s; if (interactive) live.stage = s; firstRun.current = true;
    return () => { s.dispose(); stage.current = null; if (live.stage === s) live.stage = null; };
  }, [interactive]); // eslint-disable-line
  useEffect(() => { stage.current?.setBasket(look.variant, hexOf(look)); }, [look.variant, look.color, interactive]);
  useEffect(() => { if (interactive) live.items = placed; stage.current?.setItems(placed, !firstRun.current); if (firstRun.current) { firstRun.current = false; onReady?.(); } }, [placed, interactive]); // eslint-disable-line

  // Keep the little toolbar above the chosen product.
  useEffect(() => {
    const s = stage.current; if (!s) return;
    const follow = () => { const b = selected && s.box(selected), el = bar.current; if (!b || !el) return; const r = canvas.current!.getBoundingClientRect(), half = el.offsetWidth / 2 + 6, top = b.top - r.top - el.offsetHeight - 6; el.style.left = `${Math.max(half, Math.min(r.width - half, (b.left + b.right) / 2 - r.left))}px`; el.style.top = `${Math.max(4, top)}px`; el.style.visibility = "visible"; };
    s.onFrame = selected ? follow : null; follow(); return () => { s.onFrame = null; };
  }, [selected]);

  useEffect(() => {
    if (!interactive) return; const el = canvas.current!; let p: { x: number; y: number; lx: number; id: number; uid: string | null; moved: boolean } | null = null;
    // A finger on a product moves the product; a finger beside it still scrolls the page.
    const touch = (e: TouchEvent) => { if (stage.current?.hit(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault(); };
    const down = (e: PointerEvent) => { if (e.button) return; const uid = stage.current?.hit(e.clientX, e.clientY) ?? null; p = { x: e.clientX, y: e.clientY, lx: e.clientX, id: e.pointerId, uid, moved: false }; if (uid) try { el.setPointerCapture(e.pointerId); } catch { /* fine */ } };
    const move = (e: PointerEvent) => {
      if (!p) { if (e.pointerType === "mouse" && e.target === el) el.style.cursor = stage.current?.hit(e.clientX, e.clientY) ? "grab" : "ew-resize"; return; }
      if (e.pointerId !== p.id) return; if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return; p.moved = true;
      if (p.uid) { const s = stage.current!, it = live.items.find((i) => i.uid === p!.uid), b = s.box(p.uid); if (it && b) startDrag(e, it.pid, it.uid, b.right - b.left, s.grabPoint(it.uid, p.x, p.y)); p = null; return; }
      stage.current?.turnBy((e.clientX - p.lx) * 0.28); p.lx = e.clientX;
    };
    const up = (e: PointerEvent) => { if (!p || e.pointerId !== p.id) return; if (!p.moved && e.type === "pointerup") { const now = useShop.getState().selected; select(p.uid && p.uid !== now ? p.uid : null); } p = null; };
    const outside = (e: PointerEvent) => { const t = e.target as HTMLElement; if (t !== el && !t.closest(".item-bar")) select(null); };
    el.addEventListener("touchstart", touch, { passive: false }); el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("pointerdown", outside);
    return () => { el.removeEventListener("touchstart", touch); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("pointerdown", outside); };
  }, [interactive, select]);

  const chosen = selected && items.find((i) => i.uid === selected), name = chosen && byId(chosen.pid)?.name;
  return (
    <div className="basket-canvas">
      <canvas ref={canvas} role="img" aria-label={items.length ? `Your ${isBouquet(look.variant) ? "bouquet" : "basket"} with ${items.length} item${items.length > 1 ? "s" : ""}` : "An empty basket"} />
      {failed && <p className="no-3d">This browser can't draw the 3D basket. Your items are still saved in the list.</p>}
      {chosen && <div className="item-bar" ref={bar} role="toolbar" aria-label={`Adjust ${name}`}>
        <button type="button" onClick={() => tweak(chosen.uid, { rot: -12 })} aria-label="Tilt left"><Icon n="turnl" s={18} /><span>Tilt left</span></button>
        <button type="button" onClick={() => tweak(chosen.uid, { rot: 12 })} aria-label="Tilt right"><Icon n="turnr" s={18} /><span>Tilt right</span></button>
        <button type="button" onClick={() => tweak(chosen.uid, { scale: 1 / 1.1 })} aria-label="Smaller"><Icon n="minus" s={18} /><span>Smaller</span></button>
        <button type="button" onClick={() => tweak(chosen.uid, { scale: 1.1 })} aria-label="Bigger"><Icon n="plus" s={18} /><span>Bigger</span></button>
        <button type="button" onClick={() => remove(chosen.uid)} aria-label={`Take ${name} out`}><Icon n="trash" s={18} /><span>Remove</span></button>
      </div>}
    </div>
  );
}
