import { useEffect, useState } from "react";
import { byId } from "./catalog";
import { CATEGORIES, SHOP } from "./config/shop";
import { Ghost, Toast } from "./components/bits";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Home from "./pages/Home";
import { Credits, Help } from "./pages/Info";
import List from "./pages/List";
import NotFound from "./pages/NotFound";
import Order from "./pages/Order";
import Shared from "./pages/Shared";
import Product from "./pages/Product";
import { useRoute } from "./router";
import { useShop } from "./store";

export function App({ onReady }: { onReady: () => void }) {
  const { path, query } = useRoute(), theme = useShop((s) => s.theme), slim = useShop((s) => s.slim), [menu, setMenu] = useState(false), id = decodeURIComponent(path.split("/")[2] ?? "");
  useEffect(() => { document.documentElement.dataset.theme = theme; const c = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(); document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c); }, [theme]);
  useEffect(() => { if (path !== "/") onReady(); setMenu(false); }, [path]); // eslint-disable-line
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  const cat = path.startsWith("/c/") && CATEGORIES.find((c) => c.id === id), q = query.get("q");
  useEffect(() => { const t = path.startsWith("/p/") ? byId(id)?.name : path.startsWith("/b/") ? "Shared with you" : cat ? cat.name : ({ "/shop": "All products", "/search": `Search: ${q}`, "/cart": "Your basket", "/checkout": "Checkout", "/help": "Delivery and returns", "/credits": "Photo credits" } as Record<string, string>)[path]; document.title = t ? `${t} | ${SHOP.name}` : SHOP.name; }, [path, id, cat, q]);
  const page = path === "/" ? <Home onReady={onReady} /> : path === "/shop" || path === "/search" || cat ? <List /> : path.startsWith("/p/") ? <Product id={id} /> : path === "/cart" ? <Cart /> : path === "/checkout" ? <Checkout /> : path.startsWith("/order/") ? <Order id={id} /> : path.startsWith("/b/") ? <Shared variant={id} code={path.split("/")[3] ?? ""} /> : path === "/help" ? <Help /> : path === "/credits" ? <Credits /> : <NotFound />;
  return (
    <div className={"app" + (path === "/" ? " is-home" : "") + (slim ? " slim" : "")}>
      <a className="skip" href="#main">Skip to the shop</a>
      <TopBar onMenu={() => setMenu(true)} /><Sidebar open={menu} onClose={() => setMenu(false)} />
      <main id="main" tabIndex={-1}>{page}</main>
      <Toast /><Ghost />
    </div>
  );
}
