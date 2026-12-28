import { lazy, Suspense } from "react";
import { money, photo } from "../catalog";
import { Footer, FreeDelivery, Qty, Totals } from "../components/bits";
import { ShareButton } from "../components/Share";
import { isBouquet } from "../config/basket";
import { link } from "../router";
import { subtotalOf, useLines, useShop } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

export default function Cart() {
  const items = useShop((s) => s.items), look = useShop((s) => s.look), lines = useLines();
  if (!items.length) return <div className="page"><div className="empty-page"><h1>Your basket is empty</h1><p>Go back to the shelf and drag something in.</p><a className="btn" {...link("/")}>Go to the shop floor</a></div><Footer /></div>;
  return (
    <div className="page">
      <div className="list-head"><h1>Your basket</h1><p>{items.length} item{items.length === 1 ? "" : "s"}</p></div>
      <div className="two">
        <ul className="lines">{lines.map(({ p, qty }) => <li key={p.id}><a className="line-img" {...link(`/p/${p.id}`)} tabIndex={-1} aria-hidden="true"><img src={photo(p.id)} alt="" /></a><div><a {...link(`/p/${p.id}`)}>{p.name}</a><span>{money(p.price)} each</span></div><Qty pid={p.id} qty={qty} name={p.name} /><b>{money(p.price * qty)}</b></li>)}</ul>
        <aside className="summary"><div className="mini-basket"><Suspense fallback={null}><BasketCanvas items={items} look={look} /></Suspense></div><a className="text-link" {...link("/")}>Rearrange it on the shop floor</a><FreeDelivery subtotal={subtotalOf(items)} /><Totals subtotal={subtotalOf(items)} /><a className="btn" {...link("/checkout")}>Checkout</a><ShareButton items={items} look={look} label={isBouquet(look.variant) ? "Share this bouquet" : "Share this basket"} /></aside>
      </div>
      <Footer />
    </div>
  );
}
