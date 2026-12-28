import { lazy, Suspense, useState, type FormEvent } from "react";
import { money, photo } from "../catalog";
import { SHOP } from "../config/shop";
import { FreeDelivery, Totals } from "../components/bits";
import { go, link } from "../router";
import { deliveryFee, subtotalOf, useLines, useShop } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

const FIELDS = [
  { id: "name", label: "Full name", auto: "name", test: (v: string) => v.trim().length > 2, bad: "Enter the name for the delivery label." },
  { id: "phone", label: "Mobile number", auto: "tel", type: "tel", test: (v: string) => /^(\+?92|0)3\d{9}$/.test(v.replace(/[\s-]/g, "")), bad: "Enter a Pakistani mobile number, like 0300 1234567." },
  { id: "address", label: "Address", auto: "street-address", test: (v: string) => v.trim().length > 7, bad: "Enter the house, street and area." },
  { id: "city", label: "City", auto: "address-level2", test: (v: string) => v.trim().length > 1, bad: "Enter the city." },
];
export default function Checkout() {
  const items = useShop((s) => s.items), look = useShop((s) => s.look), order = useShop((s) => s.order), lines = useLines(), [how, setHow] = useState<"standard" | "express">("standard"), [bad, setBad] = useState<Record<string, string>>({});
  if (!items.length) return <div className="page"><div className="empty-page"><h1>Nothing to check out</h1><p>Your basket is empty.</p><a className="btn" {...link("/")}>Go to the shop floor</a></div></div>;
  const sub = subtotalOf(items), total = sub + deliveryFee(sub, how);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? ""), errs = Object.fromEntries(FIELDS.filter((x) => !x.test(v(x.id))).map((x) => [x.id, x.bad]));
    setBad(errs); const first = Object.keys(errs)[0]; if (first) { document.getElementById(first)?.focus(); return; }
    // Demo: kept in this browser only. Send the order to your own backend here. Phone and address are deliberately not stored.
    const id = `TMS-${Date.now().toString(36).toUpperCase()}`; order({ id, at: Date.now(), items, look, name: v("name").trim(), city: v("city").trim(), delivery: how, total }); go(`/order/${id}`, true); scrollTo(0, 0);
  };
  return (
    <div className="page">
      <div className="list-head"><h1>Checkout</h1></div>
      <form className="two" onSubmit={submit} noValidate>
        <div className="form">
          <fieldset className="sheet"><legend>Where should it go?</legend>{FIELDS.map((x) => <label key={x.id} className={"field f-" + x.id}><span>{x.label}</span><input id={x.id} name={x.id} type={x.type ?? "text"} autoComplete={x.auto} aria-invalid={!!bad[x.id]} aria-describedby={bad[x.id] ? `${x.id}-e` : undefined} onChange={() => bad[x.id] && setBad(({ [x.id]: _, ...rest }) => rest)} />{bad[x.id] && <small id={`${x.id}-e`}>{bad[x.id]}</small>}</label>)}</fieldset>
          <fieldset className="sheet"><legend>How fast?</legend>{(["standard", "express"] as const).map((k) => <label key={k} className="pick"><input type="radio" name="how" checked={how === k} onChange={() => setHow(k)} /><span>{k === "standard" ? "Standard, 3 to 5 days" : "Express, next day"}</span><b>{deliveryFee(sub, k) ? money(deliveryFee(sub, k)) : "Free"}</b></label>)}</fieldset>
          <fieldset className="sheet"><legend>Payment</legend><label className="pick"><input type="radio" name="pay" defaultChecked /><span>Cash on delivery</span></label></fieldset>
        </div>
        <aside className="summary"><div className="mini-basket"><Suspense fallback={null}><BasketCanvas items={items} look={look} /></Suspense></div><ul className="brief">{lines.map(({ p, qty }) => <li key={p.id}><span className="tile"><img src={photo(p.id)} alt="" />{qty > 1 && <i>{qty}</i>}</span><span>{qty > 1 && <span className="sr">{qty} × </span>}{p.name}</span><b>{money(p.price * qty)}</b></li>)}</ul>{how === "standard" && <FreeDelivery subtotal={sub} />}<Totals subtotal={sub} how={how} /><button className="btn">Place order</button><p className="hint">{SHOP.name} is a demo. Nothing is charged, sent or delivered.</p></aside>
      </form>
    </div>
  );
}
