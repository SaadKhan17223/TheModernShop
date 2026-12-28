import { lazy, Suspense, useMemo } from "react";
import { money, photo } from "../catalog";
import { Footer, Totals } from "../components/bits";
import { isBouquet } from "../config/basket";
import { go, link } from "../router";
import { readShare } from "../share";
import { linesOf, settle, subtotalOf, useShop } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

/** What someone sees when they open a shared basket. Their own basket is left alone until they choose. */
export default function SharedPage({ variant, code }: { variant: string; code: string }) {
  const got = useMemo(() => { const s = readShare(variant, code); return s && { ...s, look: settle(s.items, s.look) }; }, [variant, code]), mine = useShop((s) => s.items.length), take = useShop((s) => s.take);
  if (!got?.items.length) return <div className="page"><div className="empty-page"><h1>This basket didn't open</h1><p>{got ? "Everything in it has left the shop." : "Part of the link is missing. Ask for it to be sent again, and open the whole link."}</p><a className="btn" {...link("/")}>Go to the shop floor</a></div><Footer /></div>;
  const { items, look, missing } = got, noun = isBouquet(look.variant) ? "bouquet" : "basket", sub = subtotalOf(items), use = (to: string) => { take(items, look); go(to); };
  return (
    <div className="page">
      <div className="list-head"><h1>Shared with you</h1><p>A {noun} with {items.length} item{items.length === 1 ? "" : "s"}</p></div>
      <div className="two shared">
        <div className="mini-basket"><Suspense fallback={null}><BasketCanvas items={items} look={look} /></Suspense></div>
        <aside className="summary">
          <ul className="brief">{linesOf(items).map(({ p, qty }) => <li key={p.id}><span className="tile"><img src={photo(p.id)} alt="" />{qty > 1 && <i>{qty}</i>}</span><a {...link(`/p/${p.id}`)}>{qty > 1 && <span className="sr">{qty} × </span>}{p.name}</a><b>{money(p.price * qty)}</b></li>)}</ul>
          {missing > 0 && <p className="hint">{missing === 1 ? "1 item is" : `${missing} items are`} no longer sold, so {missing === 1 ? "it was" : "they were"} left out.</p>}
          <Totals subtotal={sub} />
          <button type="button" className="btn" onClick={() => use("/checkout")}>Buy this {noun}</button><button type="button" className="btn ghosted" onClick={() => use("/")}>Change it first</button>
          {mine > 0 && <p className="hint">This replaces the {mine === 1 ? "1 item" : `${mine} items`} in your own basket. You can undo it.</p>}
        </aside>
      </div>
      <Footer />
    </div>
  );
}
