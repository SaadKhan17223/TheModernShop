import { useEffect } from "react";
import { money, photo, type Product } from "../catalog";
import { SHOP } from "../config/shop";
import { useDrag } from "../drag";
import { link } from "../router";
import { deliveryFee, useShop } from "../store";
import { Icon } from "./Icon";

/** Sends a small copy of the photo to the basket button. */
function fly(from: Element | null) {
  const to = document.getElementById("cart-btn"), im = from?.querySelector("img"); if (!im || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = im.getBoundingClientRect(), b = to.getBoundingClientRect(), c = im.cloneNode() as HTMLImageElement; c.className = "flying"; c.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.append(c);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = 26 / Math.max(a.width, 1);
  c.animate([{ transform: "none" }, { transform: `translate(${dx * 0.55}px,${dy * 0.75 - 50}px) scale(${(1 + k) / 2})`, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 0.4 }], { duration: 560, easing: "cubic-bezier(.4,0,.3,1)" }).onfinish = () => c.remove();
}
export function AddButton({ p, n = 1, wide = false }: { p: Product; n?: number; wide?: boolean }) {
  const add = useShop((s) => s.add);
  return <button type="button" className={wide ? "btn" : "btn small"} aria-label={wide ? undefined : `Add ${p.name} to basket`} onClick={(e) => { const src = e.currentTarget.closest(".card, .product"); if (add(p.id, n)) fly(src); }}>{wide ? "Add to basket" : "Add"}</button>;
}
export function Card({ p }: { p: Product }) {
  return (
    <article className="card">
      <a className="card-img" {...link(`/p/${p.id}`)} tabIndex={-1} aria-hidden="true"><img src={photo(p.id)} alt="" loading="lazy" decoding="async" /></a>
      <h3><a {...link(`/p/${p.id}`)}>{p.name}</a></h3>
      <div className="card-foot"><b>{money(p.price)}</b><AddButton p={p} /></div>
    </article>
  );
}
export function Qty({ pid, qty, name }: { pid: string; qty: number; name: string }) {
  const setQty = useShop((s) => s.setQty);
  return <div className="qty" role="group" aria-label={`Quantity of ${name}`}><button type="button" onClick={() => setQty(pid, qty - 1)} aria-label={qty === 1 ? `Remove ${name}` : "One less"}><Icon n={qty === 1 ? "trash" : "minus"} s={15} /></button><span aria-live="polite">{qty}</span><button type="button" onClick={() => setQty(pid, qty + 1)} aria-label="One more"><Icon n="plus" s={15} /></button></div>;
}
export function Totals({ subtotal, how = "standard" }: { subtotal: number; how?: "standard" | "express" }) {
  const fee = deliveryFee(subtotal, how);
  return <dl className="totals"><div><dt>Items</dt><dd>{money(subtotal)}</dd></div><div><dt>Delivery</dt><dd>{fee ? money(fee) : "Free"}</dd></div><div className="sum"><dt>Total</dt><dd>{money(subtotal + fee)}</dd></div>
    {how === "standard" && subtotal > 0 && subtotal < SHOP.delivery.freeFrom && <p className="hint">Add {money(SHOP.delivery.freeFrom - subtotal)} more for free delivery.</p>}</dl>;
}
export function Toast() {
  const t = useShop((s) => s.toast), hush = useShop((s) => s.hush), undo = useShop((s) => s.undoLast);
  useEffect(() => { if (!t) return; const id = setTimeout(hush, t.undo ? 6000 : 2600); return () => clearTimeout(id); }, [t, hush]);
  return <div className="toast-wrap" role="status">{t && <div className="toast" key={t.n}><span>{t.text}</span>{t.undo && <button type="button" onClick={undo}>Undo</button>}</div>}</div>;
}
/** The product that follows the pointer while dragging. Hidden over the basket, where the real one is shown. */
export function Ghost() {
  const d = useDrag((s) => s.drag); if (!d) return null;
  return <div className={"ghost" + (d.over ? " in" : "")} style={{ transform: `translate(${d.x}px,${d.y}px)` }}><img src={photo(d.pid)} alt="" style={{ width: d.w }} />{d.uid && !d.over && <span>Let go to take it out</span>}</div>;
}
export function Footer() {
  return <footer className="foot"><p>{SHOP.name}</p><nav aria-label="Shop information"><a {...link("/shop")}>All products</a><a {...link("/help")}>Delivery and returns</a><a {...link("/credits")}>Photo credits</a></nav></footer>;
}
