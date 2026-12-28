import { useEffect, useState } from "react";
import { money, PRODUCTS } from "../catalog";
import { SHOP } from "../config/shop";
import { Footer } from "../components/bits";

export function Help() {
  const d = SHOP.delivery;
  return <div className="page"><div className="prose"><h1>Delivery and returns</h1>
    <h2>Delivery</h2><p>Standard delivery costs {money(d.standard)} and takes 3 to 5 days. It is free on orders from {money(d.freeFrom)}. Express delivery costs {money(d.express)} and arrives the next day. You can also choose a day, from {d.chosenDay.from} to {d.chosenDay.to} days ahead, for the price of standard delivery.</p>
    <h2>Returns</h2><p>You can return an unused item in its packaging within 7 days. Food and opened beauty products can't be returned.</p>
    <h2>Payment</h2><p>Pay in cash when the order arrives. Gifts are paid for by the sender before delivery, so nobody is asked to pay for a present.</p><p className="hint">{SHOP.name} is a demo shop. These are sample policies.</p></div><Footer /></div>;
}
export function Credits() {
  const [list, setList] = useState<{ id: string; name: string; credit: string }[]>([]);
  useEffect(() => { fetch("/data/credits.json").then((r) => r.json()).then(setList, () => {}); }, []);
  return <div className="page"><div className="prose"><h1>Photo credits</h1>
    <p>{PRODUCTS.length - list.length} of the {PRODUCTS.length} sample product photos come from the <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html" rel="noreferrer">Amazon Berkeley Objects dataset</a>, credited to Amazon.com, and are used under the <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">Creative Commons Attribution 4.0</a> licence.</p>
    {list.length > 0 && <><p>The flower photos below are by individual photographers, used under <a href="https://creativecommons.org/licenses/by/2.0/" rel="noreferrer">Creative Commons Attribution 2.0</a> or from the public domain as marked.</p><ul className="credits">{list.map((c) => { const [who, licence, url] = c.credit.split(", "); return <li key={c.id}>{c.name}: <a href={url} rel="noreferrer">{who}</a>, {licence}</li>; })}</ul></>}
    <p>Changes made: backgrounds removed, photos cropped, resized and converted to AVIF. Names and descriptions were rewritten, and prices are samples.</p>
    <p>Brand names visible on packaging belong to their owners, who have not endorsed this shop.</p></div><Footer /></div>;
}
