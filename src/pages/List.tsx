import { useMemo } from "react";
import { mixed, photo, PRODUCTS, search } from "../catalog";
import { CATEGORIES, GIFT_KINDS } from "../config/shop";
import { Card, Footer } from "../components/bits";
import { go, link, useRoute } from "../router";

/** /shop, /c/:category and /search. Filters live in the address, so a filtered list can be shared or bookmarked. */
export default function List() {
  const { path, query } = useRoute(), cat = path.startsWith("/c/") ? CATEGORIES.find((c) => c.id === path.slice(3)) : undefined, q = path === "/search" ? query.get("q") ?? "" : "";
  const num = (k: string) => { const v = Number(query.get(k)); return v > 0 ? v : null; }, min = num("min"), max = num("max"), sort = query.get("sort") ?? "", only = query.get("in") ?? "", kind = query.get("kind") ?? "";
  const set = (o: Record<string, string>) => { const s = new URLSearchParams(query); Object.entries(o).forEach(([k, v]) => (v ? s.set(k, v) : s.delete(k))); go(path + (s.size ? `?${s}` : ""), true); };
  const base = useMemo(() => (path === "/search" ? search(q) : cat ? PRODUCTS.filter((p) => p.category === cat.id) : mixed(PRODUCTS)), [path, q, cat]);
  const list = useMemo(() => { const l = base.filter((p) => (!only || p.category === only) && (!kind || p.kind === kind) && (!min || p.price >= min) && (!max || p.price <= max)); return sort === "low" ? [...l].sort((a, b) => a.price - b.price) : sort === "high" ? [...l].sort((a, b) => b.price - a.price) : sort === "name" ? [...l].sort((a, b) => a.name.localeCompare(b.name)) : l; }, [base, only, kind, min, max, sort]);
  const inBase = CATEGORIES.filter((c) => base.some((p) => p.category === c.id)), title = path === "/search" ? `Results for “${q}”` : cat?.name ?? "All products";
  return (
    <div className="page">
      <header className={"list-head" + (path === "/search" ? "" : " hero")}><div><h1>{title}</h1><p>{list.length} product{list.length === 1 ? "" : "s"}</p></div>{path !== "/search" && <div className="hero-row" aria-hidden="true">{base.slice(0, 5).map((p) => <img key={p.id} src={photo(p.id)} alt="" />)}</div>}</header>
      <div className="filters">
        {!cat && inBase.length > 1 && <label>Category<select value={only} onChange={(e) => set({ in: e.target.value })}><option value="">All</option>{inBase.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        {cat?.id === "gifts" && <label>Kind of gift<select value={kind} onChange={(e) => set({ kind: e.target.value })}><option value="">All</option>{GIFT_KINDS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>}
        <label className="num">From Rs<input type="number" inputMode="numeric" min="0" step="100" placeholder="0" defaultValue={min ?? ""} key={`a${min}`} onBlur={(e) => set({ min: e.target.value })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></label>
        <label className="num">To Rs<input type="number" inputMode="numeric" min="0" step="100" placeholder="Any" defaultValue={max ?? ""} key={`b${max}`} onBlur={(e) => set({ max: e.target.value })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></label>
        <label className="sort">Sort by<select value={sort} onChange={(e) => set({ sort: e.target.value })}><option value="">Featured</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="name">Name</option></select></label>
        {(only || kind || min || max) && <button type="button" className="text-link" onClick={() => set({ in: "", kind: "", min: "", max: "" })}>Clear filters</button>}
      </div>
      {list.length ? <div className="grid">{list.map((p) => <Card key={p.id} p={p} />)}</div> : <div className="empty-page"><p>{path === "/search" && !base.length ? "No product matches those words. Check the spelling, or browse everything." : "No product fits these filters. Try a wider price range."}</p><a className="btn" {...link("/shop")}>Browse everything</a></div>}
      <Footer />
    </div>
  );
}
