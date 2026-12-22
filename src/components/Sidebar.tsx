import { photo, PRODUCTS } from "../catalog";
import { CATEGORIES, THEMES } from "../config/shop";
import { go, useRoute } from "../router";
import { useShop } from "../store";
import { Icon } from "./Icon";

/** On the shop floor a category filters the shelf in place. Everywhere else it opens that category's page. */
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { path } = useRoute(), shelf = useShop((s) => s.category), setCategory = useShop((s) => s.setCategory), theme = useShop((s) => s.theme), setTheme = useShop((s) => s.setTheme);
  const home = path === "/", now = home ? shelf : path.startsWith("/c/") ? path.slice(3) : path === "/shop" ? null : undefined;
  const pick = (id: string | null) => { onClose(); if (home) { setCategory(id); scrollTo({ top: 0, behavior: "smooth" }); } else go(id ? `/c/${id}` : "/shop"); };
  return (
    <>
      <div className={"scrim" + (open ? " on" : "")} onClick={onClose} />
      <nav id="side" className={"side" + (open ? " open" : "")} aria-label="Categories">
        <div className="side-head"><h2>Categories</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close categories"><Icon n="close" /></button></div>
        <ul>
          <li><button type="button" title="Everything" className={now === null ? "on" : ""} aria-current={now === null || undefined} onClick={() => pick(null)}><span className="side-img"><Icon n="basket" s={20} /></span><span className="side-name">Everything</span><small>{PRODUCTS.length}</small></button></li>
          {CATEGORIES.map((c) => <li key={c.id}><button type="button" title={c.name} className={now === c.id ? "on" : ""} aria-current={now === c.id || undefined} onClick={() => pick(c.id)}><span className="side-img"><img src={photo(c.photo)} alt="" loading="lazy" /></span><span className="side-name">{c.name}</span><small>{PRODUCTS.filter((p) => p.category === c.id).length}</small></button></li>)}
        </ul>
        <div className="side-themes"><span>Shop colour</span><div className="themes" role="radiogroup" aria-label="Colour theme">{THEMES.map((t) => <button type="button" key={t.id} role="radio" aria-checked={theme === t.id} aria-label={t.name} style={{ background: t.swatch }} onClick={() => setTheme(t.id)} />)}</div></div>
      </nav>
    </>
  );
}
