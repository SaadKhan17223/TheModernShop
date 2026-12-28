import { useEffect, useMemo, useRef, useState } from "react";
import { money, photo, search } from "../catalog";
import { CATEGORIES, SHOP, THEMES } from "../config/shop";
import { go, link, useRoute } from "../router";
import { wash } from "../motion";
import { useShop } from "../store";
import { Icon } from "./Icon";

function Search() {
  const { path, query } = useRoute(), typed = path === "/search" ? query.get("q") ?? "" : "", [q, setQ] = useState(typed), [open, setOpen] = useState(false), [at, setAt] = useState(-1), form = useRef<HTMLFormElement>(null);
  useEffect(() => { setQ(typed); setOpen(false); }, [typed, path]);
  useEffect(() => { const f = (e: PointerEvent) => { if (!form.current?.contains(e.target as Node)) setOpen(false); }; addEventListener("pointerdown", f); return () => removeEventListener("pointerdown", f); }, []);
  const hits = useMemo(() => search(q).slice(0, 6), [q]), show = open && q.trim().length > 0;
  const submit = () => { const t = q.trim(); if (!t) return; setOpen(false); (document.activeElement as HTMLElement)?.blur(); go(at >= 0 && hits[at] ? `/p/${hits[at].id}` : `/search?q=${encodeURIComponent(t)}`); };
  return (
    <form className="search" role="search" ref={form} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Icon n="search" s={19} />
      <input type="search" enterKeyHint="search" placeholder="Search the shop" aria-label="Search the shop" role="combobox" aria-expanded={show} aria-controls="hits" aria-activedescendant={at >= 0 ? `hit-${at}` : undefined} autoComplete="off" value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setAt(-1); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(-1, Math.min(hits.length - 1, a + (e.key === "ArrowDown" ? 1 : -1)))); } }} />
      {open && !q.trim() && <div className="hits browse"><p>Browse a category</p><div>{CATEGORIES.slice(0, 8).map((c) => <a key={c.id} {...link(`/c/${c.id}`, () => setOpen(false))}><span className="tile"><img src={photo(c.photo)} alt="" /></span>{c.name}</a>)}</div></div>}
      {show && <div className="hits" id="hits" role="listbox" aria-label="Suggestions">
        {hits.map((p, i) => <a key={p.id} id={`hit-${i}`} role="option" aria-selected={i === at} className={i === at ? "on" : ""} {...link(`/p/${p.id}`, () => setOpen(false))}><span className="hit-img"><img src={photo(p.id)} alt="" /></span><span>{p.name}</span><b>{money(p.price)}</b></a>)}
        {hits.length ? <button type="submit" className="hits-all">See all results for “{q.trim()}”</button> : <p>Nothing matches “{q.trim()}”. Try a shorter word.</p>}
      </div>}
    </form>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const count = useShop((s) => s.items.length), theme = useShop((s) => s.theme), setTheme = useShop((s) => s.setTheme), slim = useShop((s) => s.slim), toggleSlim = useShop((s) => s.toggleSlim);
  return (
    <header className="top">
      <button type="button" className="icon-btn slim-btn" onClick={toggleSlim} aria-expanded={!slim} aria-controls="side" aria-label={slim ? "Show category names" : "Show category icons only"} title={slim ? "Show category names" : "Show icons only"}><Icon n="menu" s={22} /></button>
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Categories"><Icon n="menu" s={22} /></button>
      <a className="logo" {...link("/")}><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M10 14c0-5 2-8 6-8s6 3 6 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M5 14h22l-2.4 11H7.4z" fill="currentColor" /></svg><span>{SHOP.name}</span></a>
      <Search />
      <div className="themes" role="radiogroup" aria-label="Colour theme">{THEMES.map((t) => <button type="button" key={t.id} role="radio" aria-checked={theme === t.id} aria-label={t.name} title={t.name} style={{ background: t.swatch }} onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); if (t.id !== theme) wash(() => { document.documentElement.dataset.theme = t.id; setTheme(t.id); }, b.left + b.width / 2, b.top + b.height / 2); }} />)}</div>
      <a className="cart-btn" id="cart-btn" {...link("/cart")} aria-label={`Basket, ${count} items`}><Icon n="basket" s={21} /><span className="cart-word">Basket</span><b key={count}>{count}</b></a>
    </header>
  );
}
