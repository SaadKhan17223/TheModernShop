import { BASKET, type ArrangeMode } from "../config/basket";
import { byId } from "../catalog";

/** One unit in the basket. x/y/z/rot/scale are only used once the shopper has arranged things by hand ("free"). */
export type Item = { uid: string; pid: string; x: number; y: number; z: number; rot: number; scale: number };
export type Placed = Item & { w: number; h: number };
export type LayoutSettings = { mode: ArrangeMode; spacing: number; itemSize: number };

/** Product size inside the basket. Real sizes are compressed so a charger is still visible next to a cushion. */
export function dims(pid: string) {
  const p = byId(pid); if (!p) return { w: 0.8, h: 0.8 };
  const { min, max } = BASKET.size, t = Math.min(1, Math.max(0, (p.size - 6) / 50)) ** 0.55, side = min + (max - min) * t;
  return p.ratio >= 1 ? { w: side, h: side / p.ratio } : { w: side * p.ratio, h: side };
}
const seeded = (s: string, salt: number) => { let h = salt; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 500 - 1; };

/** Works out where every unit stands. Pure: the same input always gives the same basket. */
export function arrange(items: Item[], s: LayoutSettings): Placed[] {
  const n = items.length, F = BASKET.floor, W = F.halfWidth * 2;
  const crowd = n > 10 ? Math.max(0.62, (10 / n) ** 0.4) : 1;
  const sized = items.map((it) => { const d = dims(it.pid), k = s.itemSize * crowd * it.scale; return { ...it, w: d.w * k, h: d.h * k }; });
  if (s.mode === "free" || !n) return sized;

  const rowsN = s.mode === "showcase" ? (n <= 5 ? 1 : n <= 14 ? 2 : 3) : n <= 3 ? 1 : n <= 9 ? 2 : n <= 18 ? 3 : 4;
  const tall = [...sized].sort((a, b) => b.h - a.h);          // tallest go to the back
  const out: Placed[] = []; let from = 0;
  for (let r = 0; r < rowsN; r++) {
    let row = tall.slice(from, from + Math.ceil((n - from) / (rowsN - r))); from += row.length;
    if (s.mode === "showcase") { const mid: Placed[] = []; row.forEach((it, i) => (i % 2 ? mid.push(it) : mid.unshift(it))); row = mid; }
    else row = [...row].sort((a, b) => seeded(a.uid, 7) - seeded(b.uid, 7));
    const sum = row.reduce((a, it) => a + it.w, 0);
    const wanted = s.mode === "packed" ? 0.86 : 1;
    const fit = Math.min(1, W / (sum * wanted * 0.8)), used = sum * fit;        // up to 20 % overlap before products shrink
    const gap = used < W ? ((W - used) / (row.length + 1)) * s.spacing : row.length > 1 ? (W - used) / (row.length - 1) : 0;
    let x = -(used + gap * (row.length - 1)) / 2;
    const depth = rowsN === 1 ? 0.45 : r / (rowsN - 1), z = F.zBack + (F.zFront - F.zBack) * depth;
    row.forEach((it) => {
      const w = it.w * fit, h = it.h * fit, cx = x + w / 2; x += w + gap;
      const o: Placed = { ...it, w, h, x: Math.max(-F.halfWidth, Math.min(F.halfWidth, cx)), z, y: (rowsN - 1 - r) * 0.13, rot: 0 };
      if (s.mode === "showcase") { o.z = Math.min(F.zFront, z + Math.abs(cx) * 0.16); o.rot = -cx * 3.2; }
      if (s.mode === "packed") { o.rot = seeded(it.uid, 3) * BASKET.packedTilt; o.x += seeded(it.uid, 5) * 0.07; o.y += (seeded(it.uid, 9) + 1) * 0.04; }
      out.push(o);
    });
  }
  return out;
}

/** The emptiest spot on the basket floor, for products added with a button while the basket is hand-arranged. */
export function emptySpot(items: Item[]) {
  const F = BASKET.floor; let best = { x: 0, z: 0 }, far = -1;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 3; j++) {
    const x = -F.halfWidth * 0.85 + (F.halfWidth * 1.7 * i) / 8, z = F.zFront - ((F.zFront - F.zBack) * j) / 3;
    const d = Math.min(9, ...items.map((it) => Math.hypot(it.x - x, (it.z - z) * 1.4)));
    if (d > far + 0.01) { far = d; best = { x, z }; }
  }
  return best;
}
