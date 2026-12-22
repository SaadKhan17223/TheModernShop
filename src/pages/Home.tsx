import { lazy, Suspense, useMemo, useState } from "react";
import { mixed, money, photo, PRODUCTS } from "../catalog";
import { BASKET } from "../config/basket";
import { CATEGORIES } from "../config/shop";
import { BasketArrange, BasketStyles } from "../components/BasketTools";
import { Card, Footer, Qty } from "../components/bits";
import { Icon } from "../components/Icon";
import { Peek } from "../components/Peek";
import { Shelf } from "../components/Shelf";
import type { Product } from "../catalog";
import { useDrag } from "../drag";
import { usePhone } from "../phone";
import { go, link } from "../router";
import { subtotalOf, useLines, useShop } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

const PRICES = [{ id: "all", name: "Any price", min: 0, max: 1e9 }, { id: "low", name: "Under Rs 1,500", min: 0, max: 1500 }, { id: "mid", name: "Rs 1,500 to 4,000", min: 1500, max: 4000 }, { id: "high", name: "Over Rs 4,000", min: 4000, max: 1e9 }];

export default function Home({ onReady }: { onReady: () => void }) {
  const category = useShop((s) => s.category), setCategory = useShop((s) => s.setCategory), items = useShop((s) => s.items), look = useShop((s) => s.look), clear = useShop((s) => s.clear), lines = useLines(), drag = useDrag((s) => s.drag);
  const [price, setPrice] = useState("all"), [panel, setPanel] = useState<"style" | "arrange">("style"), [sheet, setSheet] = useState(false), [peek, setPeek] = useState<Product | null>(null), phone = usePhone();
  const list = useMemo(() => { const r = PRICES.find((p) => p.id === price)!, all = PRODUCTS.filter((p) => (!category || p.category === category) && p.price >= r.min && p.price < r.max); return category ? all : mixed(all); }, [category, price]);
  const title = category ? CATEGORIES.find((c) => c.id === category)!.name : "Everything", total = subtotalOf(items);
  const cheap = useMemo(() => mixed(PRODUCTS.filter((p) => p.price < 1500)).slice(0, 10), []);
  return (
    <>
      <section className={"floor" + (sheet ? " editing" : "")} aria-label="Shop floor">
        <div className="wall">
          <div className="wall-top">
          <div className="wall-head">
            <h1>{title}</h1>
            {category && <a className="text-link" {...link(`/c/${category}`)}>View as a list</a>}
            <select aria-label="Filter by price" value={price} onChange={(e) => setPrice(e.target.value)}>{PRICES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </div>
          <div className="chips" role="group" aria-label="Filter by category"><button type="button" aria-pressed={!category} onClick={() => setCategory(null)}>Everything</button>{CATEGORIES.map((c) => <button type="button" key={c.id} aria-pressed={category === c.id} onClick={(e) => { setCategory(c.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }}>{c.name}</button>)}</div>
          </div>
          {list.length ? <Shelf products={list} title={`${title}, ${list.length} products`} onPeek={setPeek} /> : <div className="shelf empty"><p>Nothing in {title.toLowerCase()} at this price.</p><button type="button" className="btn small" onClick={() => setPrice("all")}>Show any price</button></div>}
        </div>
        <div className="counter">
          <div className={"panel" + (sheet ? " open" : "")}>
            <div className="tabs" role="tablist"><button type="button" role="tab" aria-selected={panel === "style"} onClick={() => setPanel("style")}>Basket</button><button type="button" role="tab" aria-selected={panel === "arrange"} onClick={() => setPanel("arrange")}>Arrange</button><button type="button" className="btn small sheet-x" onClick={() => setSheet(false)}>Done</button></div>
            {panel === "style" ? <BasketStyles /> : <BasketArrange />}
          </div>
          <div className={"basket" + (drag?.over ? " over" : "")}>
            <Suspense fallback={null}><BasketCanvas items={items} look={look} interactive onReady={onReady} /></Suspense>
            {(!items.length || (drag && !drag.uid)) && !sheet && <p className="basket-hint">{drag ? "Drop it in the basket" : phone ? "Tap Add, or drag a product down here" : "Drag something down into the basket"}</p>}
            <button type="button" className="basket-btn" onClick={() => setSheet(true)}><Icon n="tune" s={18} />Customise basket</button>
          </div>
          <aside className="slip" aria-label="Your basket">
            <div className="slip-head"><h2>Your basket</h2>{items.length > 0 && <button type="button" className="text-link" onClick={clear}>Empty it</button>}</div>
            <ul>{lines.map(({ p, qty }) => <li key={p.id}><img src={photo(p.id)} alt="" /><a {...link(`/p/${p.id}`)}>{p.name}</a><Qty pid={p.id} qty={qty} name={p.name} /></li>)}{!lines.length && <li className="none">Nothing here yet. Room for {BASKET.maxItems} items.</li>}</ul>
            <div className="slip-foot"><a className="slip-sum" {...link("/cart")}><span>{items.length} item{items.length === 1 ? "" : "s"}</span><b>{money(total)}</b><em>View items</em></a><button type="button" className="btn" disabled={!items.length} onClick={() => go("/checkout")}>Checkout</button></div>
          </aside>
        </div>
      </section>
      {peek && <Peek p={peek} onClose={() => setPeek(null)} />}
      <section className="block"><div className="block-head"><h2>Under Rs 1,500</h2><a className="text-link" {...link("/shop?max=1500")}>See all</a></div><div className="grid">{cheap.map((p) => <Card key={p.id} p={p} />)}</div></section>
      <section className="block"><div className="block-head"><h2>Shop by category</h2></div><div className="cats">{CATEGORIES.map((c) => <a key={c.id} {...link(`/c/${c.id}`)}><img src={photo(c.photo)} alt="" loading="lazy" /><span>{c.name}</span></a>)}</div></section>
      <Footer />
    </>
  );
}
