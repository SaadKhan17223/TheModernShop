import { useEffect, useRef, useState } from "react";
import { money, photo, type Product } from "../catalog";
import { SHOP } from "../config/shop";
import { useDrag } from "../drag";
import { carry, fly } from "../motion";
import { link } from "../router";
import { deliveryFee, useShop } from "../store";
import { Icon } from "./Icon";

/** True for a moment after a successful add, so the button can say so. */
export function useJustAdded() {
  const [on, setOn] = useState(false), id = useRef(0);
  useEffect(() => () => clearTimeout(id.current), []);
  return [on, () => { setOn(true); clearTimeout(id.current); id.current = window.setTimeout(() => setOn(false), 1100); }] as const;
}
export function AddButton({ p, n = 1, wide = false }: { p: Product; n?: number; wide?: boolean }) {
  const add = useShop((s) => s.add), [done, mark] = useJustAdded();
  return <button type="button" className={(wide ? "btn" : "btn small soft") + (done ? " done-add" : "")} aria-label={wide ? undefined : `Add ${p.name} to basket`} onClick={(e) => { const src = e.currentTarget.closest(".card, .product"); if (add(p.id, n)) { fly(src?.querySelector("img")); mark(); } }}><span className="add-was">{wide ? "Add to basket" : "Add"}</span><span className="add-now" aria-hidden={!done}><Icon n="check" s={wide ? 19 : 17} />{wide && "Added"}</span></button>;
}
/** Add turns into a quantity stepper once the product is in the basket. */
function CardBuy({ p }: { p: Product }) {
  const qty = useShop((s) => s.items.filter((i) => i.pid === p.id).length), [step, setStep] = useState(qty > 0);
  useEffect(() => { if (!qty) { setStep(false); return; } const id = setTimeout(() => setStep(true), 1100); return () => clearTimeout(id); }, [qty > 0]); // eslint-disable-line -- lets the "added" tick finish first
  return step && qty > 0 ? <Qty pid={p.id} qty={qty} name={p.name} /> : <AddButton p={p} />;
}
/** How close the basket is to free delivery. */
export function FreeDelivery({ subtotal }: { subtotal: number }) {
  const goal = SHOP.delivery.freeFrom, left = goal - subtotal;
  return <div className={"free" + (left <= 0 ? " got" : "")}><p><Icon n="truck" s={17} />{left <= 0 ? "Free delivery unlocked" : <span><b>{money(left)}</b> away from free delivery</span>}</p><span className="free-bar"><span style={{ transform: `scaleX(${Math.min(1, subtotal / goal)})` }} /></span></div>;
}
export function Card({ p }: { p: Product }) {
  const img = useRef<HTMLImageElement>(null), open = link(`/p/${p.id}`, () => carry(img.current));
  return (
    <article className="card">
      <a className="card-img" {...open} tabIndex={-1} aria-hidden="true"><img ref={img} src={photo(p.id)} alt="" loading="lazy" decoding="async" /></a>
      <h3><a {...open}>{p.name}</a></h3>
      <div className="card-foot"><b>{money(p.price)}</b><CardBuy p={p} /></div>
    </article>
  );
}
export function Qty({ pid, qty, name }: { pid: string; qty: number; name: string }) {
  const setQty = useShop((s) => s.setQty);
  return <div className="qty" role="group" aria-label={`Quantity of ${name}`}><button type="button" onClick={() => setQty(pid, qty - 1)} aria-label={qty === 1 ? `Remove ${name}` : "One less"}><Icon n={qty === 1 ? "trash" : "minus"} s={15} /></button><span aria-live="polite"><i key={qty}>{qty}</i></span><button type="button" onClick={() => setQty(pid, qty + 1)} aria-label="One more"><Icon n="plus" s={15} /></button></div>;
}
export function Totals({ subtotal, how = "standard" }: { subtotal: number; how?: "standard" | "express" }) {
  const fee = deliveryFee(subtotal, how);
  return <dl className="totals"><div><dt>Items</dt><dd>{money(subtotal)}</dd></div><div><dt>Delivery</dt><dd>{fee ? money(fee) : "Free"}</dd></div><div className="sum"><dt>Total</dt><dd>{money(subtotal + fee)}</dd></div></dl>;
}
export function Toast() {
  const t = useShop((s) => s.toast), hush = useShop((s) => s.hush), undo = useShop((s) => s.undoLast);
  useEffect(() => { if (!t) return; const id = setTimeout(hush, t.undo ? 6000 : 2600); return () => clearTimeout(id); }, [t, hush]);
  return <div className="toast-wrap" role="status">{t && <div className="toast" key={t.n}>{t.pid && <img src={photo(t.pid)} alt="" />}<span>{t.text}</span>{t.undo && <button type="button" onClick={undo}>Undo</button>}</div>}</div>;
}
/** The product that follows the pointer while dragging. Hidden over the basket, where the real one is shown. */
export function Ghost() {
  const d = useDrag((s) => s.drag); if (!d) return null;
  return <div className={"ghost" + (d.over ? " in" : "")} style={{ transform: `translate(${d.x}px,${d.y}px)` }}><img src={photo(d.pid)} alt="" style={{ width: d.w }} />{d.uid && !d.over && <span>Let go to take it out</span>}</div>;
}
export function Footer() {
  return <footer className="foot"><p>{SHOP.name}</p><nav aria-label="Shop information"><a {...link("/shop")}>All products</a><a {...link("/help")}>Delivery and returns</a><a {...link("/credits")}>Photo credits</a></nav></footer>;
}
