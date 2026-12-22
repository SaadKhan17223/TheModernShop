import { GIFT_KINDS, SHOP } from "./config/shop";

export type Product = {
  id: string; name: string; category: string; price: number;
  /** Gifts only: flower, sweet or plush. */
  kind?: string;
  /** Largest side in cm: keeps products in believable proportion to each other. */
  size: number;
  /** Photo width / height. */
  ratio: number;
  description: string; details: string[];
};

export let PRODUCTS: Product[] = [];
const index = new Map<string, Product>();
export const byId = (id: string) => index.get(id);

export async function loadCatalog() {
  const res = await fetch("/data/products.json");
  if (!res.ok) throw new Error(`Catalogue request failed (${res.status})`);
  PRODUCTS = await res.json();
  index.clear(); PRODUCTS.forEach((p) => index.set(p.id, p));
}

export const photo = (id: string, size: "s" | "l" = "s") => `/products/${id}-${size}.avif`;
export const money = (n: number) => `${SHOP.currency} ${Math.round(n).toLocaleString("en-PK")}`;

/** Takes products round-robin from each category, so "Everything" is a mix instead of ten speakers in a row. */
export function mixed(list: Product[]) {
  const groups = new Map<string, Product[]>();
  list.forEach((p) => groups.set(p.category, [...(groups.get(p.category) ?? []), p]));
  const cols = [...groups.values()], out: Product[] = [];
  for (let i = 0; out.length < list.length; i++) cols.forEach((c) => c[i] && out.push(c[i]));
  return out;
}

export function search(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return PRODUCTS.map((p) => {
    const name = p.name.toLowerCase(), rest = `${p.category} ${GIFT_KINDS.find((k) => k.id === p.kind)?.name ?? ""} ${p.description} ${p.details.join(" ")}`.toLowerCase();
    let score = 0;
    for (const w of words) { const s = name.startsWith(w) ? 5 : name.includes(w) ? 3 : rest.includes(w) ? 1 : 0; if (!s) return { p, score: 0 }; score += s; }
    return { p, score };
  }).filter((r) => r.score).sort((a, b) => b.score - a.score).map((r) => r.p);
}
