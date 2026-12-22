// One drag at a time, shared by the shelf, the basket and the picture that follows the pointer.
import { create } from "zustand";
import { useShop } from "./store";
import type { BasketStage } from "./basket3d/stage";
import type { Placed } from "./basket3d/layout";
import { bouquetDims, dims } from "./basket3d/layout";
import { isBouquet } from "./config/basket";

export type Drag = { pid: string; uid: string | null; x: number; y: number; w: number; over: boolean };
export const useDrag = create<{ drag: Drag | null }>(() => ({ drag: null }));
/** The interactive basket on screen, if there is one. `items` is what it currently shows. */
export const live: { stage: BasketStage | null; items: Placed[] } = { stage: null, items: [] };
const PREVIEW = "preview";

export function startDrag(e: PointerEvent, pid: string, uid: string | null, width: number, grab = { x: 0, y: 0.5 }) {
  if (useDrag.getState().drag) return;
  const id = e.pointerId, stage = live.stage, touch = e.pointerType !== "mouse"; let last = { x: e.clientX, y: e.clientY }, spot: { x: number; y: number; z: number } | null = null, over = false;
  const card = uid ?? PREVIEW; let shown = !!uid;
  if (uid) stage?.hold(uid, true); else stage?.invite(true);
  document.documentElement.classList.add("dragging"); useShop.getState().select(null);

  const update = () => {
    // On touch the finger hides the product, so it floats a little above it.
    const y = last.y - (touch && !uid ? 34 : 0); over = !!stage?.over(last.x, y);
    if (over && stage) {
      spot = stage.spot(last.x, y, pid, useShop.getState().look.snap, grab);
      if (!shown) { const look = useShop.getState().look, d = isBouquet(look.variant) ? bouquetDims(pid) : dims(pid), k = look.itemSize; stage.setItems([...live.items, { uid: PREVIEW, pid, ...spot, rot: 0, scale: 1, w: d.w * k, h: d.h * k }], false); stage.hold(PREVIEW, true); shown = true; }
      stage.moveTo(card, spot);
    }
    if (shown) stage?.hide(card, !over);
    useDrag.setState({ drag: { pid, uid, x: last.x, y, w: width, over } });
  };
  const finish = (drop: boolean) => {
    removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", cancel); removeEventListener("keydown", key); removeEventListener("touchmove", block);
    document.documentElement.classList.remove("dragging"); stage?.invite(false); useDrag.setState({ drag: null });
    const s = useShop.getState();
    if (!uid) {
      if (shown && stage) stage.setItems(live.items, false);
      if (drop && over && spot) {
        // In an automatic arrangement a new product joins the arrangement; in "By hand" it stays exactly where it was dropped.
        s.look.mode === "free" ? s.add(pid, 1, spot) : s.add(pid);
      }
      return;
    }
    stage?.hold(uid, false); stage?.hide(uid, false);
    if (!drop) { stage?.setItems(live.items); return; }
    if (over && spot) s.place(uid, spot); else s.remove(uid);
  };
  const move = (ev: PointerEvent) => { if (ev.pointerId === id) { last = { x: ev.clientX, y: ev.clientY }; update(); } };
  const up = (ev: PointerEvent) => { if (ev.pointerId === id) finish(true); };
  const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) finish(false); };
  const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") finish(false); };
  const block = (ev: TouchEvent) => ev.preventDefault();
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", cancel); addEventListener("keydown", key); addEventListener("touchmove", block, { passive: false });
  update();
}
