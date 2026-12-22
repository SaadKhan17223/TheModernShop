import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BASKET, VARIANTS, type ArrangeMode, type VariantId } from "./config/basket";
import { SHOP, THEMES } from "./config/shop";
import { byId, type Product } from "./catalog";
import { arrange, emptySpot, type Item } from "./basket3d/layout";

const uid = () => Math.random().toString(36).slice(2, 10);
export type Look = { variant: VariantId; color: number; mode: ArrangeMode; spacing: number; itemSize: number; snap: boolean };
export type Order = { id: string; at: number; items: Item[]; look: Look; name: string; city: string; delivery: "standard" | "express"; total: number };
type Spot = { x: number; y: number; z: number };
type State = {
  items: Item[]; look: Look; theme: string; slim: boolean; orders: Order[]; category: string | null; selected: string | null; undo: Item[] | null;
  toast: { text: string; undo: boolean; n: number } | null;
  add: (pid: string, n?: number, at?: Spot) => boolean; remove: (uid: string) => void; setQty: (pid: string, n: number) => void; clear: () => void; undoLast: () => void;
  place: (uid: string, at: Spot) => void; tweak: (uid: string, d: { rot?: number; scale?: number }) => void;
  setLook: (l: Partial<Look>) => void; select: (uid: string | null) => void; setCategory: (c: string | null) => void; setTheme: (t: string) => void; toggleSlim: () => void; say: (text: string) => void; hush: () => void; order: (o: Order) => void;
};
/** Turns an automatic arrangement into stored positions, so one product can be moved without the rest jumping. */
const freeze = (items: Item[], look: Look): Item[] => look.mode === "free" ? items : arrange(items, look).map(({ w, h, ...it }) => it);
let n = 0; const note = (text: string, undo = false) => ({ text, undo, n: ++n });

export const useShop = create<State>()(persist((set, get) => ({
  items: [], look: { ...BASKET.defaults }, theme: THEMES[0].id, slim: false, orders: [], category: null, selected: null, undo: null, toast: null,
  add: (pid, qty = 1, at) => {
    const { items, look } = get(), room = BASKET.maxItems - items.length, name = byId(pid)?.name; if (!name) return false;
    if (room < qty) { set({ toast: note(room > 0 ? `Only ${room} more will fit in this basket` : `This basket is full at ${BASKET.maxItems} items`) }); return false; }
    const free = !!at || look.mode === "free"; let list = free ? freeze(items, look) : items;
    for (let i = 0; i < qty; i++) { const p = at ?? (free ? { ...emptySpot(list), y: 0 } : { x: 0, y: 0, z: 0 }); list = [...list, { uid: uid(), pid, ...p, rot: 0, scale: 1 }]; }
    set({ items: list, look: free ? { ...look, mode: "free" } : look, undo: items, toast: note(`${name} is in your basket`) }); return true;
  },
  remove: (id) => { const { items } = get(), it = items.find((i) => i.uid === id); if (it) set({ items: items.filter((i) => i.uid !== id), undo: items, selected: null, toast: note(`${byId(it.pid)?.name ?? "Item"} removed`, true) }); },
  setQty: (pid, q) => {
    const { items } = get(), mine = items.filter((i) => i.pid === pid); if (q > mine.length) { get().add(pid, q - mine.length); return; }
    const drop = new Set(mine.slice(Math.max(0, q)).map((i) => i.uid)); if (drop.size) set({ items: items.filter((i) => !drop.has(i.uid)), undo: items, selected: null, toast: q <= 0 ? note(`${byId(pid)?.name} removed`, true) : null });
  },
  clear: () => { const { items } = get(); if (items.length) set({ items: [], undo: items, selected: null, toast: note("Basket emptied", true) }); },
  undoLast: () => { const u = get().undo; if (u) set({ items: u, undo: null, toast: null }); },
  place: (id, at) => set((s) => ({ items: freeze(s.items, s.look).map((i) => (i.uid === id ? { ...i, ...at } : i)), look: { ...s.look, mode: "free" } })),
  tweak: (id, d) => set((s) => ({ items: freeze(s.items, s.look).map((i) => (i.uid === id ? { ...i, rot: Math.max(-90, Math.min(90, i.rot + (d.rot ?? 0))), scale: Math.max(0.6, Math.min(1.6, i.scale * (d.scale ?? 1))) } : i)), look: { ...s.look, mode: "free" } })),
  setLook: (l) => set((s) => { const look = { ...s.look, ...l }; return { look, items: l.mode === "free" ? freeze(s.items, s.look) : s.items, selected: l.mode ? null : s.selected }; }),
  select: (selected) => set({ selected }), setCategory: (category) => set({ category }), setTheme: (theme) => set({ theme }), toggleSlim: () => set((s) => ({ slim: !s.slim })),
  say: (text) => set({ toast: note(text) }), hush: () => set({ toast: null }),
  order: (o) => set((s) => ({ orders: [o, ...s.orders].slice(0, 10), items: [], undo: null, selected: null, toast: null })),
}), {
  name: "modern-shop", version: 1, partialize: (s) => ({ items: s.items, look: s.look, theme: s.theme, slim: s.slim, orders: s.orders }),
  // Products can leave the catalogue between visits, and settings can change shape.
  merge: (saved, now) => {
    const p = (saved ?? {}) as Partial<State>, look = { ...now.look, ...p.look }; if (!VARIANTS.some((v) => v.id === look.variant)) look.variant = BASKET.defaults.variant;
    look.color = Math.min(look.color, VARIANTS.find((v) => v.id === look.variant)!.colors.length - 1);
    return { ...now, look, slim: !!p.slim, theme: THEMES.some((t) => t.id === p.theme) ? p.theme! : now.theme, orders: p.orders ?? [], items: (p.items ?? []).filter((i) => byId(i.pid)) };
  },
  skipHydration: true,
}));

export type Line = { p: Product; qty: number };
export const linesOf = (items: Item[]): Line[] => { const m = new Map<string, Line>(); items.forEach((i) => { const l = m.get(i.pid), p = byId(i.pid); if (l) l.qty++; else if (p) m.set(i.pid, { p, qty: 1 }); }); return [...m.values()]; };
export const subtotalOf = (items: Item[]) => items.reduce((a, i) => a + (byId(i.pid)?.price ?? 0), 0);
export const deliveryFee = (subtotal: number, how: "standard" | "express" = "standard") => !subtotal ? 0 : how === "express" ? SHOP.delivery.express : subtotal >= SHOP.delivery.freeFrom ? 0 : SHOP.delivery.standard;
export const useLines = () => { const items = useShop((s) => s.items); return useMemo(() => linesOf(items), [items]); };
export const hexOf = (l: Look) => VARIANTS.find((v) => v.id === l.variant)!.colors[l.color].hex;
