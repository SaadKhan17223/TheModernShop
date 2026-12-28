// Small motion helpers. Every one of them steps aside for people who prefer reduced motion.
import { flushSync } from "react-dom";
import { live } from "./drag";

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
const start = (f: () => void) => (document as unknown as { startViewTransition?: (f: () => void) => VT }).startViewTransition?.(f);

/** Changes the page with a soft crossfade where the browser supports it, instantly where it doesn't. */
export function swap(update: () => void) {
  if (still() || document.hidden || !("startViewTransition" in document)) { update(); return; }
  const t = start(() => flushSync(update)); t?.ready.catch(() => {}); t?.finished.catch(() => {});
}
/** Marks the photo that should travel to the next page and become its main picture. */
export function carry(img: Element | null | undefined) {
  document.querySelectorAll<HTMLElement>("[data-carry], .product-img img").forEach((e) => { e.style.viewTransitionName = "none"; });
  if (img) { (img as HTMLElement).dataset.carry = ""; (img as HTMLElement).style.viewTransitionName = "photo"; }
}
/** Washes the new theme over the page from the swatch that was pressed. */
export function wash(update: () => void, x: number, y: number) {
  if (still() || !("startViewTransition" in document)) { update(); return; }
  const root = document.documentElement; root.classList.add("washing"); const t = start(() => flushSync(update)); if (!t) return;
  t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 560, easing: "cubic-bezier(.65,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  t.finished.catch(() => {}).then(() => root.classList.remove("washing"));
}

/** Sends a copy of a photo in an arc to the 3D basket if it is on screen, otherwise to the basket button. */
export function fly(img: Element | null | undefined) {
  if (!img || still()) return;
  const stage = document.querySelector(".is-home .basket"), to = stage ?? document.getElementById("cart-btn"); if (!to) return;
  const a = img.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width) return;
  const c = img.cloneNode() as HTMLImageElement; c.className = "flying"; c.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.append(c);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height * (stage ? 0.42 : 0.5) - a.top - a.height / 2, k = stage ? 0.72 : 26 / a.width, ms = stage ? 400 : 560;
  if (live.stage && stage) live.stage.arriveAt = performance.now() + ms - 60;
  c.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${Math.min(dy * 0.5 - 46, dy * 0.35)}px) scale(${(1 + k) / 2 + 0.06})`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: stage ? 0.9 : 0.3 }], { duration: ms, easing: "cubic-bezier(.45,.05,.35,1)" }).onfinish = () => c.remove();
}
