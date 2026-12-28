import { useEffect, useMemo, useState } from "react";
import { byId, money, photo, PRODUCTS } from "../catalog";
import { CATEGORIES, SHOP } from "../config/shop";
import { AddButton, Card, Footer } from "../components/bits";
import { Icon } from "../components/Icon";
import { go, link } from "../router";
import { useShop } from "../store";
import NotFound from "./NotFound";

export default function ProductPage({ id }: { id: string }) {
  const p = byId(id), [n, setN] = useState(1), have = useShop((s) => s.items.filter((i) => i.pid === id).length), add = useShop((s) => s.add);
  useEffect(() => setN(1), [id]);
  const more = useMemo(() => PRODUCTS.filter((x) => x.category === p?.category && x.id !== id).slice(0, 5), [p, id]);
  if (!p) return <NotFound />; const cat = CATEGORIES.find((c) => c.id === p.category);
  return (
    <div className="page">
      <nav className="crumbs" aria-label="You are here"><a {...link("/")}>Shop</a><span>/</span><a {...link(`/c/${p.category}`)}>{cat?.name}</a></nav>
      <article className="product">
        <div className="product-img"><img src={photo(p.id, "l")} alt={p.name} fetchPriority="high" style={{ backgroundImage: `url(${photo(p.id)})`, aspectRatio: p.ratio }} /></div>
        <div className="product-info">
          <h1>{p.name}</h1><p className="price">{money(p.price)}</p><p className="desc">{p.description}</p>
          {p.details.length > 0 && <ul className="details">{p.details.map((d) => <li key={d}><Icon n="check" s={17} />{d}</li>)}</ul>}
          <div className="buy"><div className="qty big" role="group" aria-label="Quantity"><button type="button" disabled={n <= 1} onClick={() => setN(n - 1)} aria-label="One less"><Icon n="minus" s={17} /></button><span>{n}</span><button type="button" disabled={n >= 10} onClick={() => setN(n + 1)} aria-label="One more"><Icon n="plus" s={17} /></button></div><AddButton p={p} n={n} wide /><button type="button" className="btn ghosted" onClick={() => { if (have || add(p.id, n)) go("/checkout"); }}>Buy now</button></div>
          {have > 0 && <p className="have">{have} in your basket. <a {...link("/")}>See it in the basket</a></p>}
          <ul className="facts"><li><Icon n="truck" s={22} /><b>Delivery in 3 to 5 days</b><span>{money(SHOP.delivery.standard)}, free from {money(SHOP.delivery.freeFrom)}</span></li><li><Icon n="back" s={22} /><b>7 days to return</b><span>Unused, in its packaging</span></li><li><Icon n="cash" s={22} /><b>Cash on delivery</b><span>Pay when it arrives</span></li></ul>
        </div>
      </article>
      {more.length > 0 && <section className="block flat"><div className="block-head"><h2>More in {cat?.name.toLowerCase()}</h2><a className="text-link" {...link(`/c/${p.category}`)}>See all</a></div><div className="grid">{more.map((x) => <Card key={x.id} p={x} />)}</div></section>}
      <Footer />
    </div>
  );
}
