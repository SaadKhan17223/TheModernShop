import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";
import { isBouquet, VARIANTS } from "../src/config/basket";
import { CATEGORIES, SHOP } from "../src/config/shop";

type P = { id: string; name: string; category: string; price: number; description: string };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const host = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : SHOP.url);

/**
 * Chat apps and search engines read the page before any script runs, so every product, category and shared-basket page
 * gets its own small HTML file with its own title, text and picture. These pictures are JPEG because WhatsApp can't
 * show AVIF. The shop itself never loads them.
 */
export function previews(): Plugin {
  let out = "dist";
  return {
    name: "link-previews", apply: "build", configResolved(c) { out = c.build.outDir; },
    async closeBundle() {
      const html = readFileSync(join(out, "index.html"), "utf8"), products: P[] = JSON.parse(readFileSync("public/data/products.json", "utf8"));
      const page = (file: string, o: { title: string; text: string; image: string; url?: string; hide?: boolean }) => {
        const tags = [["og:site_name", SHOP.name], ["og:type", "website"], ["og:title", o.title], ["og:description", o.text], ...(o.url ? [["og:url", host + o.url]] : []), ["og:image", host + o.image], ["og:image:type", "image/jpeg"], ["og:image:width", "1200"], ["og:image:height", "630"]].map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`);
        const s = html.replace(/<title>.*?<\/title>/, () => `<title>${esc(o.title === SHOP.name ? o.title : `${o.title} | ${SHOP.name}`)}</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(o.text)}" />`)
          .replace("</head>", () => `  ${[...tags, `<meta name="twitter:card" content="summary_large_image" />`, ...(o.hide ? [`<meta name="robots" content="noindex" />`] : [])].join("\n    ")}\n  </head>`);
        mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), s);
      };
      const rs = (n: number) => `${SHOP.currency} ${n.toLocaleString("en-US")}`;
      page("index.html", { title: SHOP.name, text: "Pick products off the shelf, drop them into a 3D basket and arrange it your way.", image: "/share/market.jpg", url: "/" });
      for (const p of products) page(`p/${p.id}/index.html`, { title: p.name, text: `${rs(p.price)}. ${p.description}`, image: `/share/p/${p.id}.jpg`, url: `/p/${p.id}` });
      for (const c of CATEGORIES) { const own = products.filter((p) => p.category === c.id); page(`c/${c.id}/index.html`, { title: c.name, text: `${own.length} products from ${rs(Math.min(...own.map((p) => p.price)))}.`, image: `/share/p/${c.photo}.jpg`, url: `/c/${c.id}` }); }
      for (const v of VARIANTS) { const noun = isBouquet(v.id) ? "bouquet" : "basket"; page(`b/${v.id}.html`, { title: `Someone shared a ${noun} with you`, text: "Open it to see what's inside, buy it as it is or change it.", image: `/share/${v.id}.jpg`, hide: true }); }
      // Product photo in the middle, so it survives being cropped to a square.
      const back = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx=".5" cy=".46" r=".55"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfecd8"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`)).png().toBuffer();
      mkdirSync(join(out, "share/p"), { recursive: true });
      await Promise.all(products.map(async (p) => { const img = await sharp(`public/products/${p.id}-l.avif`).resize(560, 520, { fit: "inside" }).png().toBuffer(); await sharp(back).composite([{ input: img, gravity: "centre" }]).jpeg({ quality: 80, mozjpeg: true }).toFile(join(out, `share/p/${p.id}.jpg`)); }));
    },
  };
}
