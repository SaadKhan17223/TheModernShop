import { useSyncExternalStore, type MouseEvent } from "react";

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
addEventListener("popstate", emit);

export function go(to: string, replace = false) {
  if (to === location.pathname + location.search) return;
  history[replace ? "replaceState" : "pushState"](null, "", to);
  emit(); if (!replace) scrollTo({ top: 0, behavior: "instant" });
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const snap = () => location.pathname + location.search;
export function useRoute() {
  const url = new URL(useSyncExternalStore(subscribe, snap), location.origin);
  return { path: url.pathname.replace(/\/+$/, "") || "/", query: url.searchParams };
}
/** Props for a normal <a> that navigates without reloading (Ctrl/Cmd-click still opens a tab). */
export const link = (to: string, also?: () => void) => ({
  href: to,
  onClick: (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); also?.(); go(to); },
});
