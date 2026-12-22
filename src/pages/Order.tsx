import { lazy, Suspense } from "react";
import { money } from "../catalog";
import { link } from "../router";
import { linesOf, useShop } from "../store";
import NotFound from "./NotFound";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

export default function OrderPage({ id }: { id: string }) {
  const o = useShop((s) => s.orders.find((x) => x.id === id)); if (!o) return <NotFound />;
  return (
    <div className="page"><div className="done">
      <div className="mini-basket big"><Suspense fallback={null}><BasketCanvas items={o.items} look={o.look} /></Suspense></div>
      <h1>Order placed</h1><p>Thanks, {o.name.split(" ")[0]}. Order {o.id} is set for {o.delivery === "express" ? "express" : "standard"} delivery to {o.city}, packed the way you arranged it.</p>
      <ul className="brief">{linesOf(o.items).map(({ p, qty }) => <li key={p.id}><span>{qty} × {p.name}</span><b>{money(p.price * qty)}</b></li>)}<li className="sum"><span>Total with delivery</span><b>{money(o.total)}</b></li></ul>
      <p className="hint">This is a demo order. It is saved in this browser only.</p><a className="btn" {...link("/")}>Back to the shop floor</a>
    </div></div>
  );
}
