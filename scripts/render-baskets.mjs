// Re-renders the small basket pictures in public/baskets, and the link-preview pictures in public/share, from the real 3D baskets.
//   npm run dev   (in one terminal)      node scripts/render-baskets.mjs   (in another)
import { chromium } from "@playwright/test";
import sharp from "sharp";
const b = await chromium.launch({ channel: process.env.CHROME ? undefined : "chromium", executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage(); await p.goto(process.env.URL ?? "http://localhost:5173/help");
await p.waitForSelector("#loader", { state: "detached" });
const render = (big) => p.evaluate(async (big) => {
  const { BasketStage } = await import("/src/basket3d/stage.ts"), { VARIANTS, isBouquet } = await import("/src/config/basket.ts"), { arrange } = await import("/src/basket3d/layout.ts"), out = {};
  for (const v of VARIANTS) {
    const box = document.createElement("div"); box.style.cssText = `position:fixed;left:0;top:0;width:${big ? 1200 : 384}px;height:${big ? 630 : 288}px`; const c = document.createElement("canvas"); box.append(c); document.body.append(box);
    const s = new BasketStage(c); s.setBasket(v.id, v.colors[0].hex);
    if (big || isBouquet(v.id)) { const pids = !isBouquet(v.id) ? ["extra-virgin-olive-oil-250-ml", "blue-elephant-soft-toy-20-cm", "argan-oil-conditioner", "round-ceramic-vase-blue-green", "brown-dial-analogue-watch", "red-rose-single-stem"] : ["pink-rose-single-stem", "red-rose-single-stem", "ivory-rose-single-stem", "white-daisy-single-stem", "lilac-rose-single-stem", "pink-rose-single-stem", "white-daisy-single-stem"]; s.setItems(arrange(pids.map((pid, i) => ({ uid: "t" + i, pid, x: 0, y: 0, z: 0, rot: 0, scale: 1 })), { variant: v.id, mode: "rows", spacing: 0.4, itemSize: 1.1 }), false); await new Promise((r) => setTimeout(r, 1500)); } await new Promise((r) => requestAnimationFrame(() => { s.draw(0); out[v.id] = c.toDataURL("image/png"); r(); })); s.dispose(); box.remove();
  }
  return out;
}, big);
const shots = await render(false), wide = await render(true);
for (const [id, url] of Object.entries(shots)) await sharp(Buffer.from(url.split(",")[1], "base64")).resize(192, 144).avif({ quality: 60 }).toFile(new URL(`../public/baskets/${id}.avif`, import.meta.url).pathname);
for (const [id, url] of Object.entries(shots)) if (process.env.DEBUG) await sharp(Buffer.from(url.split(",")[1], "base64")).toFile(`${process.env.DEBUG}/${id}.png`);
const back = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx=".5" cy=".46" r=".55"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfecd8"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>');
for (const [id, url] of Object.entries(wide)) await sharp(back).composite([{ input: await sharp(Buffer.from(url.split(",")[1], "base64")).resize(1200, 630).png().toBuffer() }]).jpeg({ quality: 82, mozjpeg: true }).toFile(new URL(`../public/share/${id}.jpg`, import.meta.url).pathname);
console.log("baskets:", Object.keys(shots).join(", ")); await b.close();
