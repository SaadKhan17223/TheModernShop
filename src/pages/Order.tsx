import { lazy, Suspense } from "react";
import { money, photo } from "../catalog";
import { ShareButton } from "../components/Share";
import { isBouquet } from "../config/basket";
import { sayDay } from "../dates";
import { link } from "../router";
import { linesOf, useShop } from "../store";
import NotFound from "./NotFound";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

export default function OrderPage({ id }: { id: string }) {
  const o = useShop((s) => s.orders.find((x) => x.id === id)); if (!o) return <NotFound />;
  const lines = linesOf(o.items), pieces = lines.reduce((n, l) => n + l.qty, 0), sub = lines.reduce((n, l) => n + l.p.price * l.qty, 0), fee = o.total - sub;
  return (
    <div className="page"><div className="done">
      <header className="done-head">
        <svg className="tick" viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><circle cx="24" cy="24" r="22" /><path d="M14.500 24.500 21 31l13-14" /></svg>
        <h1>Order placed</h1><p>Thanks, {o.name.split(" ")[0]}. We'll pack it {o.gift ? `for ${o.gift.to.split(" ")[0]} ` : ""}the way you arranged it.</p>
      </header>
      <section className="receipt" aria-label="Your order">
        <div className="mini-basket"><Suspense fallback={null}><BasketCanvas items={o.items} look={o.look} /></Suspense></div>
        <dl className="receipt-facts"><div><dt>Order</dt><dd>{o.id}</dd></div><div><dt>Delivery</dt><dd>{o.day ? sayDay(o.day) : o.delivery === "express" ? "Express" : "Standard"} to {o.city}</dd></div></dl>
        {o.gift?.message && <figure className="gift-card"><blockquote>{o.gift.message}</blockquote><figcaption>From {o.name.split(" ")[0]} to {o.gift.to.split(" ")[0]}</figcaption></figure>}
        {/* Long orders stay folded so the total and the way back are in view */}
        <details className="receipt-items" open={lines.length <= 2}>
          <summary><span className="stack" aria-hidden="true">{lines.slice(0, 4).map(({ p }) => <span key={p.id}><img src={photo(p.id)} alt="" /></span>)}</span><span>{pieces} {pieces === 1 ? "item" : "items"}</span></summary>
          <ul className="brief">{lines.map(({ p, qty }) => <li key={p.id}><span className="tile"><img src={photo(p.id)} alt="" loading="lazy" />{qty > 1 && <i>{qty}</i>}</span><span>{qty > 1 && <span className="sr">{qty} × </span>}{p.name}</span><b>{money(p.price * qty)}</b></li>)}</ul>
        </details>
        <dl className="totals"><div><dt>Items</dt><dd>{money(sub)}</dd></div><div><dt>Delivery</dt><dd>{fee > 0 ? money(fee) : "Free"}</dd></div><div className="sum"><dt>Total</dt><dd>{money(o.total)}</dd></div></dl>
      </section>
      <a className="btn" {...link("/")}>Back to the shop floor</a>
      <ShareButton items={o.items} look={o.look} label={isBouquet(o.look.variant) ? "Share this bouquet" : "Share this basket"} />
      <p className="hint">This is a demo order, saved in this browser only.</p>
    </div></div>
  );
}
