import { BASKET, VARIANTS, type ArrangeMode, type VariantId } from "./config/basket";
import { PRODUCTS } from "./catalog";
import type { Item } from "./basket3d/layout";
import type { Look } from "./store";

/**
 * A whole basket packed into a link: /b/<basket>/<code>. Nothing is stored on a server and nothing personal goes in.
 * Code = version, colour, arrangement, spacing, item size (one character each), then 4 characters per product,
 * plus 10 more per product when it was arranged by hand (x, y, z, tilt, size). Letters and digits only, so chat apps
 * never cut the link short or read part of it as formatting.
 */
const ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", V = "1", MODES: ArrangeMode[] = ["rows", "showcase", "packed", "free"];
const put = (n: number, len: number) => { let s = ""; for (let i = 0; i < len; i++) { s = ABC[n % 62] + s; n = Math.floor(n / 62); } return s; };
const take = (s: string) => [...s].reduce((n, c) => n * 62 + ABC.indexOf(c), 0);
/** Short code for a product, made from its id, so links survive the catalogue being reordered or added to. */
export const short = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return put(h % 62 ** 4, 4); };
const RANGE = [["x", -2, 2], ["y", -1, 3], ["z", -1, 1], ["rot", -90, 90], ["scale", 0.6, 1.6]] as const, TOP = 62 * 62 - 1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function sharePath(items: Item[], look: Look) {
  const free = look.mode === "free", head = V + put(look.color, 1) + put(MODES.indexOf(look.mode), 1) + put(Math.round(look.spacing * 20), 1) + put(Math.round((look.itemSize - 0.7) * 20), 1);
  return `/b/${look.variant}/${head}${items.map((i) => short(i.pid) + (free ? RANGE.map(([k, lo, hi]) => put(Math.round(((clamp(i[k], lo, hi) - lo) / (hi - lo)) * TOP), 2)).join("") : "")).join("")}`;
}
export type Shared = { items: Item[]; look: Look; missing: number };
/** Reads a link back. Null when it isn't a basket link or part of it was lost. */
export function readShare(variant: string, code: string): Shared | null {
  const v = VARIANTS.find((x) => x.id === variant), mode = MODES[take(code[2] ?? "")], size = mode === "free" ? 14 : 4, body = code.slice(5);
  if (!v || !mode || code[0] !== V || !/^[0-9A-Za-z]+$/.test(code) || !body || body.length % size || body.length / size > BASKET.maxItems) return null;
  const known = new Map(PRODUCTS.map((p) => [short(p.id), p.id])), items: Item[] = []; let missing = 0;
  for (let n = 0; n * size < body.length; n++) {
    const s = body.slice(n * size, (n + 1) * size), pid = known.get(s.slice(0, 4)); if (!pid) { missing++; continue; }
    const it: Item = { uid: `s${n}`, pid, x: 0, y: 0, z: 0, rot: 0, scale: 1 };
    if (mode === "free") RANGE.forEach(([k, lo, hi], j) => { it[k] = Math.round((lo + (take(s.slice(4 + j * 2, 6 + j * 2)) / TOP) * (hi - lo)) * 1000) / 1000; });
    items.push(it);
  }
  return { items, missing, look: { ...BASKET.defaults, variant: v.id as VariantId, color: clamp(take(code[1]), 0, v.colors.length - 1), mode, spacing: clamp(take(code[3]) / 20, 0, 1), itemSize: clamp(0.7 + take(code[4]) / 20, 0.7, 1.3) } };
}
