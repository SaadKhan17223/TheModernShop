import { lazy, Suspense, useState, type FormEvent } from "react";
import { money, photo } from "../catalog";
import { isBouquet } from "../config/basket";
import { SHOP } from "../config/shop";
import { FreeDelivery, Totals } from "../components/bits";
import { dayFromNow, sayDay } from "../dates";
import { go, link } from "../router";
import { deliveryFee, subtotalOf, useLines, useShop, type How } from "../store";
const BasketCanvas = lazy(() => import("../components/BasketCanvas"));

type Field = { id: string; label: string; auto: string; type?: string; test: (v: string) => boolean; bad: string };
const isName = (v: string) => v.trim().length > 2, isMobile = (v: string) => /^(\+?92|0)3\d{9}$/.test(v.replace(/[\s-]/g, "")), BAD_MOBILE = "Enter a Pakistani mobile number, like 0300 1234567.";
/** Where it goes. For a gift these are the other person's details, so the browser shouldn't fill in the shopper's own. */
const goesTo = (gift: boolean): Field[] => [
  { id: "name", label: gift ? "Their full name" : "Full name", auto: gift ? "off" : "name", test: isName, bad: "Enter the name for the delivery label." },
  { id: "phone", label: gift ? "Their mobile number" : "Mobile number", auto: gift ? "off" : "tel", type: "tel", test: isMobile, bad: BAD_MOBILE },
  { id: "address", label: gift ? "Their address" : "Address", auto: gift ? "off" : "street-address", test: (v) => v.trim().length > 7, bad: "Enter the house, street and area." },
  { id: "city", label: gift ? "Their city" : "City", auto: gift ? "off" : "address-level2", test: (v) => v.trim().length > 1, bad: "Enter the city." },
];
const FROM: Field[] = [
  { id: "from", label: "Your name", auto: "name", test: isName, bad: "Enter your name, so they know who sent it." },
  { id: "fromPhone", label: "Your mobile number", auto: "tel", type: "tel", test: isMobile, bad: BAD_MOBILE },
];
export default function Checkout() {
  const items = useShop((s) => s.items), look = useShop((s) => s.look), order = useShop((s) => s.order), lines = useLines(), [how, setHow] = useState<How>("standard"), [bad, setBad] = useState<Record<string, string>>({});
  const [gift, setGift] = useState(() => isBouquet(look.variant)), [words, setWords] = useState(""), D = SHOP.delivery, first = dayFromNow(D.chosenDay.from), last = dayFromNow(D.chosenDay.to);
  if (!items.length) return <div className="page"><div className="empty-page"><h1>Nothing to check out</h1><p>Your basket is empty.</p><a className="btn" {...link("/")}>Go to the shop floor</a></div></div>;
  const sub = subtotalOf(items), total = sub + deliveryFee(sub, how), noun = isBouquet(look.variant) ? "bouquet" : "basket";
  const fields: Field[] = [...goesTo(gift), ...(gift ? FROM : []), ...(how === "day" ? [{ id: "day", label: "Deliver on", auto: "off", type: "date", test: (v: string) => v >= first && v <= last, bad: `Choose a day from ${sayDay(first)} to ${sayDay(last)}.` }] : [])];
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? ""), errs = Object.fromEntries(fields.filter((x) => !x.test(v(x.id))).map((x) => [x.id, x.bad]));
    setBad(errs); const wrong = Object.keys(errs)[0]; if (wrong) { document.getElementById(wrong)?.focus(); return; }
    // Demo: kept in this browser only. Send the order to your own backend here. Phone numbers and the address are deliberately not stored.
    const id = `TMS-${Date.now().toString(36).toUpperCase()}`; order({ id, at: Date.now(), items, look, name: v(gift ? "from" : "name").trim(), city: v("city").trim(), delivery: how, total, ...(how === "day" && { day: v("day") }), ...(gift && { gift: { to: v("name").trim(), message: words.trim() } }) }); go(`/order/${id}`, true); scrollTo(0, 0);
  };
  const input = (x: Field, more = {}) => <label key={x.id} className={"field f-" + x.id}><span>{x.label}</span><input id={x.id} name={x.id} type={x.type ?? "text"} autoComplete={x.auto} aria-invalid={!!bad[x.id]} aria-describedby={bad[x.id] ? `${x.id}-e` : undefined} onChange={() => bad[x.id] && setBad(({ [x.id]: _, ...rest }) => rest)} {...more} />{bad[x.id] && <small id={`${x.id}-e`}>{bad[x.id]}</small>}</label>;
  const speeds: [How, string][] = [["standard", "Standard, 3 to 5 days"], ["express", "Express, next day"], ["day", "On a day you choose"]];
  return (
    <div className="page">
      <div className="list-head"><h1>Checkout</h1></div>
      <form className="two" onSubmit={submit} noValidate>
        <div className="form">
          <fieldset className="sheet pair who"><legend>Who is it for?</legend>{[false, true].map((g) => <label key={String(g)} className="pick"><input type="radio" name="who" checked={gift === g} onChange={() => { setGift(g); setBad({}); }} /><span>{g ? "It's a gift" : "It's for me"}</span></label>)}</fieldset>
          <fieldset className="sheet pair"><legend>Where should it go?</legend>{goesTo(gift).map((x) => input(x))}</fieldset>
          {gift && <fieldset className="sheet pair"><legend>Who is it from?</legend>{FROM.map((x) => input(x))}
            <label className="field note-field"><span>Message on the card <em>(optional)</em></span><textarea name="message" rows={3} maxLength={SHOP.gift.messageMax} value={words} onChange={(e) => setWords(e.target.value)} aria-describedby="left" /><span className="left" id="left">{SHOP.gift.messageMax - words.length} characters left</span></label></fieldset>}
          <fieldset className="sheet"><legend>When should it arrive?</legend>{speeds.map(([k, name]) => <label key={k} className="pick"><input type="radio" name="how" checked={how === k} onChange={() => setHow(k)} /><span>{name}</span><b>{deliveryFee(sub, k) ? money(deliveryFee(sub, k)) : "Free"}</b></label>)}{how === "day" && input(fields[fields.length - 1], { min: first, max: last })}</fieldset>
          <fieldset className="sheet"><legend>Payment</legend><label className="pick"><input type="radio" name="pay" defaultChecked key={String(gift)} /><span>{gift ? "Bank transfer from you, before delivery" : "Cash on delivery"}</span></label>{gift && <p className="hint">There's no cash on delivery for gifts, so the person receiving it is never asked to pay.</p>}</fieldset>
        </div>
        <aside className="summary"><div className="mini-basket"><Suspense fallback={null}><BasketCanvas items={items} look={look} /></Suspense></div><ul className="brief">{lines.map(({ p, qty }) => <li key={p.id}><span className="tile"><img src={photo(p.id)} alt="" />{qty > 1 && <i>{qty}</i>}</span><span>{qty > 1 && <span className="sr">{qty} × </span>}{p.name}</span><b>{money(p.price * qty)}</b></li>)}</ul>{how !== "express" && <FreeDelivery subtotal={sub} />}<Totals subtotal={sub} how={how} /><button className="btn">{gift ? `Send this ${noun}` : "Place order"}</button><p className="hint">{SHOP.name} is a demo. Nothing is charged, sent or delivered.</p></aside>
      </form>
    </div>
  );
}
