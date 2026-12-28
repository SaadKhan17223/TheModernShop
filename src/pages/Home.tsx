import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { mixed, photo, PRODUCTS } from "../catalog";
import { BASKET, isBouquet } from "../config/basket";
import { CATEGORIES, GIFT_KINDS } from "../config/shop";
import { BasketArrange, BasketStyles, BouquetStyles } from "../components/BasketTools";
import { FreeDelivery, Qty } from "../components/bits";
import { Glide } from "../components/Glide";
import { Icon } from "../components/Icon";
import { Peek } from "../components/Peek";
import { Roll } from "../components/Roll";
import { ShareButton } from "../components/Share";
import { Shelf } from "../components/Shelf";
import type { Product } from "../catalog";
import { useDrag } from "../drag";
import { still } from "../motion";
import { usePhone } from "../phone";
import { go, link } from "../router";
import { canBouquet, subtotalOf, useLines, useShop } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

const PRICES = [{ id: "all", name: "Any price", min: 0, max: 1e9 }, { id: "low", name: "Under Rs 1,500", min: 0, max: 1500 }, { id: "mid", name: "Rs 1,500 to 4,000", min: 1500, max: 4000 }, { id: "high", name: "Over Rs 4,000", min: 4000, max: 1e9 }];

export default function Home({ onReady }: { onReady: () => void }) {
  const category = useShop((s) => s.category), setCategory = useShop((s) => s.setCategory), items = useShop((s) => s.items), look = useShop((s) => s.look), clear = useShop((s) => s.clear), lines = useLines(), drag = useDrag((s) => s.drag);
  const [price, setPrice] = useState("all"), [panel, setPanel] = useState<"basket" | "bouquet" | "arrange">("basket"), [sheet, setSheet] = useState(false), [peek, setPeek] = useState<Product | null>(null), phone = usePhone(), setLook = useShop((s) => s.setLook), [kind, setKind] = useState<string | null>(null);
  const gifts = category === "gifts", bouquet = isBouquet(look.variant), noun = bouquet ? "bouquet" : "basket", offer = !bouquet && canBouquet(items);
  useEffect(() => { if (category !== "gifts") setKind(null); }, [category]);
  // Phones: keep the chosen category in view, also when coming back to this page with one already chosen.
  const chips = useRef<HTMLDivElement>(null), settled = useRef(false);
  useEffect(() => { const el = chips.current, on = el?.querySelector<HTMLElement>(':scope > [aria-pressed="true"]:not(.kind)'); if (el && on) el.scrollTo({ left: on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: settled.current && !still() ? "smooth" : "instant" }); settled.current = true; }, [category, phone]);
  const showGifts = () => { setCategory("gifts"); setPrice("all"); setSheet(false); };
  const makeBouquet = () => { setLook(look.bouquet ?? { variant: "cone", color: 0 }); setPanel("bouquet"); };
  const list = useMemo(() => { const r = PRICES.find((p) => p.id === price)!, all = PRODUCTS.filter((p) => (!category || p.category === category) && (!gifts || !kind || p.kind === kind) && p.price >= r.min && p.price < r.max); return category ? all : mixed(all); }, [category, price, kind, gifts]);
  const title = category ? CATEGORIES.find((c) => c.id === category)!.name : "Everything", total = subtotalOf(items);
  const kinds = [{ id: null, name: "All gifts" }, ...GIFT_KINDS].map((k) => <button type="button" key={k.name} className="kind" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.name}</button>);
  return (
    <>
      <section className={"floor" + (sheet ? " editing" : "")} aria-label="Shop floor">
        <div className="wall">
          <div className="wall-top">
          <div className="wall-head">
            <h1>{title}</h1>{!gifts && <span className="how-many">{list.length} products</span>}
            {gifts && <Glide className="kinds" role="group" aria-label="Kind of gift">{kinds}</Glide>}
            <select className="cat-pick" aria-label="Filter carousel by category" value={category ?? ""} onChange={(e) => setCategory(e.target.value || null)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <span className={"price-pick" + (price === "all" ? "" : " on")}><span aria-hidden="true">Price</span><select aria-label="Filter by price" value={price} onChange={(e) => setPrice(e.target.value)}>{PRICES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></span>
          </div>
          <div className="chips" ref={chips} role="group" aria-label="Filter by category"><button type="button" aria-pressed={!category} onClick={() => setCategory(null)}>Everything</button>{CATEGORIES.map((c) => <Fragment key={c.id}><button type="button" aria-pressed={category === c.id} onClick={(e) => { setCategory(c.id); }}><img src={photo(c.photo)} alt="" />{c.name}</button>{phone && gifts && c.id === "gifts" && kinds}</Fragment>)}</div>
          </div>
          {list.length ? <Shelf products={list} title={`${title}, ${list.length} products`} onPeek={setPeek} /> : <div className="shelf empty"><p>Nothing in {title.toLowerCase()} at this price.</p><button type="button" className="btn small" onClick={() => setPrice("all")}>Show any price</button></div>}
        </div>
        <div className="counter">
          <div className={"panel" + (sheet ? " open" : "")}>
            <div className="tabs-row"><Glide className="tabs" role="tablist"><button type="button" role="tab" aria-selected={panel === "basket"} onClick={() => setPanel("basket")}>Basket</button><button type="button" role="tab" className={canBouquet(items) ? "" : "shut"} aria-selected={panel === "bouquet"} onClick={() => setPanel("bouquet")}>Bouquet</button><button type="button" role="tab" aria-selected={panel === "arrange"} onClick={() => setPanel("arrange")}>Arrange</button></Glide><button type="button" className="btn small sheet-x" onClick={() => setSheet(false)}>Done</button></div>
            {panel === "basket" ? <BasketStyles /> : panel === "bouquet" ? <BouquetStyles onGifts={showGifts} /> : <BasketArrange />}
          </div>
          <div className={"basket" + (drag?.over ? " over" : "")}>
            <Suspense fallback={null}><BasketCanvas items={items} look={look} interactive onReady={onReady} /></Suspense>
            {(!items.length || (drag && !drag.uid)) && !sheet && <p className={"basket-hint" + (drag ? " live" : "")}>{drag ? `Drop it in the ${noun}` : phone ? "Tap Add, or drag a product down here" : "Drag something down into the basket"}</p>}
            {items.length > 0 && !drag && <ShareButton items={items} look={look} className="share-btn" />}
            <div className="basket-btns">{offer && <button type="button" className="basket-btn offer" onClick={makeBouquet}><Icon n="flower" s={20} />Make a bouquet</button>}<button type="button" className="basket-btn custom" onClick={() => { if (bouquet && panel === "basket") setPanel("bouquet"); setSheet(true); }}><Icon n="tune" s={18} />{offer ? "Customise" : `Customise ${noun}`}</button></div>
          </div>
          <aside className="slip" aria-label={`Your ${noun}`}>
            <div className="slip-head"><h2>Your {noun}</h2>{items.length > 0 && <button type="button" className="text-link" onClick={clear}>Empty it</button>}</div>
            <ul>{lines.map(({ p, qty }) => <li key={p.id}><span className="tile"><img src={photo(p.id)} alt="" /></span><a {...link(`/p/${p.id}`)}>{p.name}</a><Qty pid={p.id} qty={qty} name={p.name} /></li>)}{!lines.length && <li className="none">Nothing here yet. This {noun} holds up to {BASKET.maxItems} items.</li>}</ul>
            <div className="slip-foot">{items.length > 0 && <FreeDelivery subtotal={total} />}<a className="slip-sum" {...link("/cart")}><span>{items.length} item{items.length === 1 ? "" : "s"}</span><b><Roll value={total} /></b><em>View items</em></a><button type="button" className="btn" disabled={!items.length} onClick={() => go("/checkout")}>Checkout</button></div>
          </aside>
        </div>
      </section>
      {peek && <Peek p={peek} onClose={() => setPeek(null)} />}
    </>
  );
}
