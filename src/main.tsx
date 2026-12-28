import { createRoot } from "react-dom/client";
import "@fontsource/marcellus";
import "@fontsource-variable/figtree";
import "./styles.css";
import { App } from "./App";
import { loadCatalog, mixed, photo, PRODUCTS } from "./catalog";
import { useShop } from "./store";

const loader = document.getElementById("loader"), bar = document.getElementById("loader-bar");
let done = 0; const STEPS = 10; // real steps: catalogue, fonts, 7 shelf photos, basket
const tick = () => { done = Math.min(STEPS, done + 1); bar?.style.setProperty("--p", String(done / STEPS)); };
let gone = false;
function finish() { if (gone) return; gone = true; bar?.style.setProperty("--p", "1"); loader?.classList.add("out"); dispatchEvent(new Event("shop-open")); setTimeout(() => loader?.remove(), 420); }

async function start() {
  if (location.pathname === "/") import("./components/BasketCanvas"); // fetch the 3D code alongside the catalogue
  try { await loadCatalog(); } catch {
    if (loader) { loader.querySelector("p")!.textContent = "The shop didn't load. Check your connection and try again."; const b = document.createElement("button"); b.textContent = "Try again"; b.onclick = () => location.reload(); loader.append(b); } return;
  }
  tick(); await useShop.persist.rehydrate();
  const soft = <T,>(p: Promise<T>) => p.catch(() => {}).then(tick);
  const ready = Promise.all([soft(document.fonts.ready), ...mixed(PRODUCTS).slice(0, 7).map((p) => { const i = new Image(); i.src = photo(p.id); return soft(i.decode()); })]);
  createRoot(document.getElementById("root")!).render(<App onReady={() => { tick(); ready.then(finish); }} />);
  setTimeout(finish, 8000); // never trap anyone behind the loader on a slow line
}
start();
