import { BASKET, BOUQUET, isBouquet, type ArrangeMode, type VariantId } from "../config/basket";
import { byId } from "../catalog";

/** One unit in the basket. x/y/z/rot/scale are only used once the shopper has arranged things by hand ("free"). */
export type Item = { uid: string; pid: string; x: number; y: number; z: number; rot: number; scale: number };
export type Placed = Item & { w: number; h: number };
export type LayoutSettings = { variant: VariantId; mode: ArrangeMode; spacing: number; itemSize: number };

/** Product size inside the basket. Real sizes are compressed so a charger is still visible next to a cushion. */
export function dims(pid: string) {
  const p = byId(pid); if (!p) return { w: 0.8, h: 0.8 };
  const { min, max } = BASKET.size, t = Math.min(1, Math.max(0, (p.size - 6) / 50)) ** 0.55, side = min + (max - min) * t;
  return p.ratio >= 1 ? { w: side, h: side / p.ratio } : { w: side * p.ratio, h: side };
}
const seeded = (s: string, salt: number) => { let h = salt; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 500 - 1; };

/** Works out where every unit stands. Pure: the same input always gives the same basket. */
export function arrange(items: Item[], s: LayoutSettings): Placed[] {
  if (isBouquet(s.variant)) return bouquet(items, s);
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

export function bouquetDims(pid: string) { const d = dims(pid), k = BOUQUET.scale[byId(pid)?.kind ?? "sweet"] ?? 1; return { w: d.w * k, h: d.h * k }; }

/**
 * Arranges gifts the way a florist would: teddies in front, sweets beside them, flowers rising behind.
 * With only flowers it builds a round dome, biggest blooms in the middle.
 */
function bouquet(items: Item[], s: LayoutSettings): Placed[] {
  const n = items.length, crowd = Math.min(1, (8 / Math.max(1, n)) ** 0.36), k = s.itemSize * crowd, A = BOUQUET.area;
  const sized = items.map((it) => { const d = bouquetDims(it.pid); return { ...it, w: d.w * k * it.scale, h: d.h * k * it.scale }; });
  if (s.mode === "free" || !n) return sized;
  const of = (kind: string) => sized.filter((it) => (byId(it.pid)?.kind ?? "sweet") === kind).sort((a, b) => b.w * b.h - a.w * a.h);
  const plush = of("plush"), sweets = of("sweet"), flowers = of("flower"), out: Placed[] = [], wide = 0.78 + 0.5 * s.spacing, RAD = Math.PI / 180;
  const put = (it: Placed, x: number, middle: number, z: number, rot: number) => out.push({ ...it, x: Math.max(-A.halfWidth, Math.min(A.halfWidth, x)), y: Math.max(A.bottom, Math.min(A.top, middle - it.h / 2)), z, rot });
  const row = (list: Placed[], step: number, middle: number, z: number, tilt: number) => list.forEach((it, i) => { const u = i - (list.length - 1) / 2; put(it, u * step * wide, middle - Math.abs(u) * 0.04, z - Math.abs(u) * 0.015, u * tilt); });

  if (s.mode === "showcase") {
    // A hand fan: everything leans out from one point below the wrap.
    const fan = (list: Placed[], r: number, reach: number, z: number) => list.forEach((it, i) => { const a = list.length === 1 ? 0 : (-reach + (2 * reach * i) / (list.length - 1)) * Math.min(1, 0.45 + list.length * 0.14); put(it, Math.sin(a * RAD) * r * wide, Math.cos(a * RAD) * r - 0.62, z - i * 0.002, a * 0.7); });
    const inner: Placed[] = []; [...plush, ...sweets].forEach((it, i) => (i % 2 ? inner.push(it) : inner.unshift(it)));
    const rows = Math.max(1, Math.ceil(flowers.length / 7)), low = inner.length ? 1.5 : 1.2;
    for (let r = 0, from = 0; r < rows; r++) { const take = Math.ceil((flowers.length - from) / (rows - r)); fan(flowers.slice(from, from + take), low + (rows - 1 - r) * 0.32, 50, -0.28 + r * 0.12); from += take; }
    fan(inner, 1.02, 40, 0.3); return out;
  }
  const front = plush.length + sweets.length > 0;
  if (!front) {
    const m = flowers.length, full = m < 2 ? 0 : Math.min(1, 0.4 + 0.6 * Math.sqrt(m / 10));
    flowers.forEach((it, i) => { const t = m < 2 ? 0 : Math.sqrt((i + 0.35) / m), a = i * 2.39996 + 0.6, x = Math.cos(a) * t * full, y = Math.sin(a) * t * full; put(it, x * 0.95 * wide, 0.66 + y * 0.6 * wide, 0.28 - t * 0.5 - y * 0.1, x * 16); });
  } else {
    // Flowers: arches over whatever sits in front.
    const m = flowers.length, arches = m <= 5 ? 1 : m <= 13 ? 2 : 3;
    for (let r = 0, from = 0; r < arches; r++) {
      const list = flowers.slice(from, from + Math.ceil(((m - from) * (r + 2)) / (arches === 1 ? 2 : (arches - r) * (r + 2.6)))), left = m - from; if (r === arches - 1 && list.length < left) list.push(...flowers.slice(from + list.length)); from += list.length;
      const reach = Math.min(78, 24 * Math.max(1, list.length - 1) * (list.length < 3 ? 0.9 : 1) / (list.length < 3 ? 1 : 1.15)), R = 0.8 + r * 0.26;
      list.forEach((it, i) => { const a = list.length === 1 ? 0 : -reach + (2 * reach * i) / (list.length - 1), x = Math.sin(a * RAD) * R * wide; put(it, x, 0.36 + Math.cos(a * RAD) * R * 0.92, -0.1 - r * 0.11 - i * 0.002, x * 16); });
    }
    if (plush.length <= 3) row(plush, 0.8, 0.5, 0.22, 4); else { row(plush.slice(3), 0.6, 0.92, 0.08, 4); row(plush.slice(0, 3), 0.72, 0.4, 0.24, 4); }
    if (plush.length) sweets.forEach((it, i) => { const side = i % 2 ? 1 : -1, d = Math.floor(i / 2); put(it, side * (0.5 + plush.length * 0.12 + d * 0.2) * wide, 0.26 + d * 0.13, 0.33 - d * 0.02, side * (11 + d * 5)); });
    else if (sweets.length <= 5) row(sweets, Math.min(0.46, 1.9 / sweets.length), flowers.length ? 0.4 : 0.6, 0.3, 7);
    else { const back = Math.floor(sweets.length / 2); row(sweets.slice(0, back), Math.min(0.42, 1.9 / back), 0.85, 0.12, 6); row(sweets.slice(back), Math.min(0.42, 1.9 / (sweets.length - back)), 0.32, 0.3, 6); }
  }
  // Garden: the same shape, loosened up.
  return s.mode === "packed" ? out.map((it) => { const q = 0.92 + (seeded(it.uid, 11) + 1) * 0.09; return { ...it, w: it.w * q, h: it.h * q, x: it.x + seeded(it.uid, 5) * 0.09, y: Math.min(A.top, it.y + seeded(it.uid, 9) * 0.12), rot: it.rot + seeded(it.uid, 3) * 13 }; }) : out;
}

/** The emptiest spot in the holder, for products added with a button while things are hand-arranged. */
export function openSpot(items: Item[], variant: VariantId) {
  if (!isBouquet(variant)) return { ...emptySpot(items), y: 0 };
  const A = BOUQUET.area; let best = { x: 0, y: 0.4, z: A.front }, far = -1;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const x = -0.95 + i * 0.2375, y = 0.1 + j * 0.25; if ((x / 1.05) ** 2 + ((y - 0.5) / 0.75) ** 2 > 1) continue; const d = Math.min(9, ...items.map((it) => Math.hypot(it.x - x, it.y - y))) - Math.abs(x) * 0.05; if (d > far + 0.01) { far = d; best = { x, y, z: A.front }; } }
  return best;
}

/** The emptiest spot on the basket floor, for products added with a button while the basket is hand-arranged. */
function emptySpot(items: Item[]) {
  const F = BASKET.floor; let best = { x: 0, z: 0 }, far = -1;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 3; j++) {
    const x = -F.halfWidth * 0.85 + (F.halfWidth * 1.7 * i) / 8, z = F.zFront - ((F.zFront - F.zBack) * j) / 3;
    const d = Math.min(9, ...items.map((it) => Math.hypot(it.x - x, (it.z - z) * 1.4)));
    if (d > far + 0.01) { far = d; best = { x, z }; }
  }
  return best;
}
