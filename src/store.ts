import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BASKET, BOUQUET, isBouquet, VARIANTS, type ArrangeMode, type VariantId } from "./config/basket";
import { SHOP, THEMES } from "./config/shop";
import { byId, type Product } from "./catalog";
import { arrange, openSpot, type Item } from "./basket3d/layout";

const uid = () => Math.random().toString(36).slice(2, 10);
export type Look = { variant: VariantId; color: number; mode: ArrangeMode; spacing: number; itemSize: number; snap: boolean;
  /** The basket to go back to when a bouquet is no longer possible, and the bouquet used last. */
  basket?: { variant: VariantId; color: number }; bouquet?: { variant: VariantId; color: number } };
export type Order = { id: string; at: number; items: Item[]; look: Look; name: string; city: string; delivery: How; total: number;
  /** The chosen day (YYYY-MM-DD) and the gift card, when there are any. */
  day?: string; gift?: { to: string; message: string } };
export type How = "standard" | "express" | "day";
type Spot = { x: number; y: number; z: number };
type State = {
  items: Item[]; look: Look; theme: string; slim: boolean; orders: Order[]; category: string | null; selected: string | null; undo: { items: Item[]; look: Look } | null;
  toast: { text: string; undo: boolean; n: number; pid?: string } | null;
  add: (pid: string, n?: number, at?: Spot) => boolean; remove: (uid: string) => void; setQty: (pid: string, n: number) => void; clear: () => void; undoLast: () => void;
  place: (uid: string, at: Spot) => void; tweak: (uid: string, d: { rot?: number; scale?: number }) => void;
  setLook: (l: Partial<Look>) => void; select: (uid: string | null) => void; setCategory: (c: string | null) => void; setTheme: (t: string) => void; toggleSlim: () => void; say: (text: string) => void; hush: () => void; order: (o: Order) => void; take: (items: Item[], look: Look) => void;
};
/** Turns an automatic arrangement into stored positions, so one product can be moved without the rest jumping. */
const freeze = (items: Item[], look: Look): Item[] => look.mode === "free" ? items : arrange(items, look).map(({ w, h, ...it }) => it);
/** Bouquets are for gifts only: every product has to be from the gifts category, and there has to be at least one. */
export const canBouquet = (items: Item[]) => items.length > 0 && items.every((i) => byId(i.pid)?.category === BOUQUET.category);
/** Puts everything back in a basket as soon as the bouquet rule no longer holds. */
export const settle = (items: Item[], look: Look): Look => isBouquet(look.variant) && !canBouquet(items) ? { ...look, ...(look.basket ?? { variant: BASKET.defaults.variant, color: BASKET.defaults.color }), mode: "rows" } : look;
/** In a bouquet the product touched last sits in front. */
const behind = (items: Item[], look: Look) => isBouquet(look.variant) ? items.map((i) => ({ ...i, z: Math.max(BOUQUET.area.back, i.z - 0.02) })) : items;
let n = 0; const note = (text: string, undo = false, pid?: string) => ({ text, undo, pid, n: ++n });

export const useShop = create<State>()(persist((set, get) => ({
  items: [], look: { ...BASKET.defaults }, theme: THEMES[0].id, slim: false, orders: [], category: null, selected: null, undo: null, toast: null,
  add: (pid, qty = 1, at) => {
    const { items, look } = get(), room = BASKET.maxItems - items.length, name = byId(pid)?.name; if (!name) return false;
    if (room < qty) { set({ toast: note(room > 0 ? `Only ${room} more will fit` : `That's full at ${BASKET.maxItems} items`) }); return false; }
    const free = !!at || look.mode === "free", bouquet = isBouquet(look.variant); let list = free ? behind(freeze(items, look), look) : items;
    for (let i = 0; i < qty; i++) { const p = at ?? (free ? openSpot(list, look.variant) : { x: 0, y: 0, z: 0 }); list = [...list, { uid: uid(), pid, ...p, rot: 0, scale: 1 }]; }
    const next = settle(list, free ? { ...look, mode: "free" } : look), left = bouquet && !isBouquet(next.variant);
    set({ items: list, look: next, undo: { items, look }, toast: left ? note(`Bouquets are for gifts only, so everything is back in a basket`, true) : note(`${name} is in your ${bouquet ? "bouquet" : "basket"}`, false, pid) }); return true;
  },
  remove: (id) => { const { items, look } = get(), it = items.find((i) => i.uid === id), rest = items.filter((i) => i.uid !== id); if (it) set({ items: rest, look: settle(rest, look), undo: { items, look }, selected: null, toast: note(`${byId(it.pid)?.name ?? "Item"} removed`, true, it.pid) }); },
  setQty: (pid, q) => {
    const { items, look } = get(), mine = items.filter((i) => i.pid === pid); if (q > mine.length) { get().add(pid, q - mine.length); return; }
    const drop = new Set(mine.slice(Math.max(0, q)).map((i) => i.uid)); const rest = items.filter((i) => !drop.has(i.uid)); if (drop.size) set({ items: rest, look: settle(rest, look), undo: { items, look }, selected: null, toast: q <= 0 ? note(`${byId(pid)?.name} removed`, true, pid) : null });
  },
  clear: () => { const { items, look } = get(); if (items.length) set({ items: [], look: settle([], look), undo: { items, look }, selected: null, toast: note("All taken out", true) }); },
  undoLast: () => { const u = get().undo; if (u) set({ ...u, undo: null, toast: null }); },
  place: (id, at) => set((s) => ({ items: behind(freeze(s.items, s.look), s.look).map((i) => (i.uid === id ? { ...i, ...at } : i)), look: { ...s.look, mode: "free" } })),
  tweak: (id, d) => set((s) => ({ items: freeze(s.items, s.look).map((i) => (i.uid === id ? { ...i, rot: Math.max(-90, Math.min(90, i.rot + (d.rot ?? 0))), scale: Math.max(0.6, Math.min(1.6, i.scale * (d.scale ?? 1))) } : i)), look: { ...s.look, mode: "free" } })),
  setLook: (l) => set((s) => {
    const look = { ...s.look, ...l }, was = isBouquet(s.look.variant), is = isBouquet(look.variant); if (is && !canBouquet(s.items)) return {};
    if (is) look.bouquet = { variant: look.variant, color: look.color }; else look.basket = { variant: look.variant, color: look.color };
    if (was !== is) { look.mode = "rows"; return { look, selected: null }; } return { look, items: l.mode === "free" ? freeze(s.items, s.look) : s.items, selected: l.mode ? null : s.selected }; }),
  /** Swaps in a basket someone shared. */
  take: (list, l) => { const { items, look } = get(), mine = list.map((i) => ({ ...i, uid: uid() })), next = settle(mine, { ...look, ...l }), v = { variant: next.variant, color: next.color }; set({ items: mine, look: { ...next, ...(isBouquet(next.variant) ? { bouquet: v } : { basket: v }) }, undo: { items, look }, selected: null, toast: note(`The ${isBouquet(next.variant) ? "bouquet" : "basket"} is yours now`, items.length > 0) }); },
  select: (selected) => set({ selected }), setCategory: (category) => set({ category }), setTheme: (theme) => set({ theme }), toggleSlim: () => set((s) => ({ slim: !s.slim })),
  say: (text) => set({ toast: note(text) }), hush: () => set({ toast: null }),
  order: (o) => set((s) => ({ orders: [o, ...s.orders].slice(0, 10), items: [], look: settle([], s.look), undo: null, selected: null, toast: null })),
}), {
  name: "modern-shop", version: 1, partialize: (s) => ({ items: s.items, look: s.look, theme: s.theme, slim: s.slim, orders: s.orders }),
  // Products can leave the catalogue between visits, and settings can change shape.
  merge: (saved, now) => {
    const p = (saved ?? {}) as Partial<State>, look = { ...now.look, ...p.look }; if (!VARIANTS.some((v) => v.id === look.variant)) look.variant = BASKET.defaults.variant;
    look.color = Math.min(look.color, VARIANTS.find((v) => v.id === look.variant)!.colors.length - 1);
    const items = (p.items ?? []).filter((i) => byId(i.pid));
    return { ...now, look: settle(items, look), slim: !!p.slim, theme: THEMES.some((t) => t.id === p.theme) ? p.theme! : now.theme, orders: p.orders ?? [], items };
  },
  skipHydration: true,
}));

export type Line = { p: Product; qty: number };
export const linesOf = (items: Item[]): Line[] => { const m = new Map<string, Line>(); items.forEach((i) => { const l = m.get(i.pid), p = byId(i.pid); if (l) l.qty++; else if (p) m.set(i.pid, { p, qty: 1 }); }); return [...m.values()]; };
export const subtotalOf = (items: Item[]) => items.reduce((a, i) => a + (byId(i.pid)?.price ?? 0), 0);
export const deliveryFee = (subtotal: number, how: How = "standard") => !subtotal ? 0 : how === "express" ? SHOP.delivery.express : subtotal >= SHOP.delivery.freeFrom ? 0 : SHOP.delivery.standard;
export const useLines = () => { const items = useShop((s) => s.items); return useMemo(() => linesOf(items), [items]); };
export const hexOf = (l: Look) => VARIANTS.find((v) => v.id === l.variant)!.colors[l.color].hex;
