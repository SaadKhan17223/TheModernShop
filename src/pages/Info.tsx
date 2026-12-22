import { money, PRODUCTS } from "../catalog";
import { SHOP } from "../config/shop";
import { Footer } from "../components/bits";

export function Help() {
  const d = SHOP.delivery;
  return <div className="page"><div className="prose"><h1>Delivery and returns</h1>
    <h2>Delivery</h2><p>Standard delivery costs {money(d.standard)} and takes 3 to 5 days. It is free on orders from {money(d.freeFrom)}. Express delivery costs {money(d.express)} and arrives the next day.</p>
    <h2>Returns</h2><p>You can return an unused item in its packaging within 7 days. Food and opened beauty products can't be returned.</p>
    <h2>Payment</h2><p>Pay in cash when the order arrives.</p><p className="hint">{SHOP.name} is a demo shop. These are sample policies.</p></div><Footer /></div>;
}
export function Credits() {
  return <div className="page"><div className="prose"><h1>Photo credits</h1>
    <p>The {PRODUCTS.length} sample product photos come from the <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html" rel="noreferrer">Amazon Berkeley Objects dataset</a>, credited to Amazon.com, and are used under the <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">Creative Commons Attribution 4.0</a> licence.</p>
    <p>Changes made: backgrounds removed, photos cropped, resized and converted to AVIF. Names and descriptions were rewritten, and prices are samples.</p>
    <p>Brand names visible on packaging belong to their owners, who have not endorsed this shop.</p></div><Footer /></div>;
}
