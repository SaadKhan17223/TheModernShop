// Turns catalog/products.csv into public/data/products.json, and any new photo in catalog/photos into two AVIF files.
//   npm run catalog
// Put a photo at catalog/photos/<product id>.(jpg|png|webp|avif|tif). A white or transparent background works best:
// white that touches the edge of the photo is removed so the product can stand on the shelf and in the basket.
import { readFile, writeFile, readdir, mkdir, access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/products"), PHOTOS = path.join(ROOT, "catalog/photos");
const exists = (p) => access(p).then(() => true, () => false);

function parseCsv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim().replace(/^\uFEFF/, ""), (r[i] ?? "").trim()])));
}

/** Flood-fills near-white pixels inwards from the border and makes them transparent. */
async function cutOut(file) {
  const { data, info } = await sharp(file).rotate().resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, n = w * h;
  let transparent = 0; for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 10) transparent++;
  if (transparent < n * 0.02) {
    const white = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    const seen = new Uint8Array(n), queue = new Int32Array(n); let head = 0, tail = 0;
    const push = (i) => { if (!seen[i] && white(i) > 236) { seen[i] = 1; queue[tail++] = i; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (head < tail) { const i = queue[head++], x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
    for (let i = 0; i < n; i++) if (seen[i]) data[i * 4 + 3] = Math.max(0, Math.round((255 - white(i)) * 4));
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer();
}

const rows = parseCsv(await readFile(path.join(ROOT, "catalog/products.csv"), "utf8"));
await mkdir(OUT, { recursive: true }); await mkdir(path.join(ROOT, "public/data"), { recursive: true });
const photos = new Map((await readdir(PHOTOS)).filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f)).map((f) => [f.replace(/\.[^.]+$/, ""), path.join(PHOTOS, f)]));
const KINDS = ["flower", "sweet", "plush"], DEFAULT_CREDIT = "Amazon.com (Amazon Berkeley Objects), CC BY 4.0", credits = [];
const seen = new Set(), products = [], problems = [];
for (const r of rows) {
  const price = Number(r.price), size = Number(r.size_cm);
  if (!/^[a-z0-9-]+$/.test(r.id ?? "")) { problems.push(`"${r.id}": id may only use a-z, 0-9 and dashes`); continue; }
  if (seen.has(r.id)) { problems.push(`${r.id}: id is used twice`); continue; } seen.add(r.id);
  if (!r.name || !r.category || !(price > 0) || !(size > 0)) { problems.push(`${r.id}: needs name, category, price and size_cm`); continue; }
  if (r.category === "gifts" && !KINDS.includes(r.kind)) { problems.push(`${r.id}: gifts need a kind, one of ${KINDS.join(", ")}`); continue; }
  const small = path.join(OUT, `${r.id}-s.avif`), large = path.join(OUT, `${r.id}-l.avif`);
  if (photos.has(r.id)) {
    const cut = await cutOut(photos.get(r.id));
    await sharp(cut).resize(360, 360, { fit: "inside", withoutEnlargement: true }).avif({ quality: 52, effort: 5 }).toFile(small);
    await sharp(cut).resize(900, 900, { fit: "inside", withoutEnlargement: true }).avif({ quality: 55, effort: 5 }).toFile(large);
    console.log("photo ", r.id);
  }
  if (!(await exists(small)) || !(await exists(large))) { problems.push(`${r.id}: no photo. Add catalog/photos/${r.id}.jpg`); continue; }
  const m = await sharp(small).metadata();
  if (r.credit && r.credit !== DEFAULT_CREDIT) credits.push({ id: r.id, name: r.name, credit: r.credit });
  products.push({ id: r.id, name: r.name, category: r.category, ...(r.kind ? { kind: r.kind } : {}), price, size, ratio: +(m.width / m.height).toFixed(3), description: r.description, details: r.details ? r.details.split(";").map((s) => s.trim()).filter(Boolean) : [] });
}
await writeFile(path.join(ROOT, "public/data/products.json"), JSON.stringify(products));
await writeFile(path.join(ROOT, "public/data/credits.json"), JSON.stringify(credits));
console.log(`${products.length} products written`);
if (problems.length) { console.error("\nSkipped:\n- " + problems.join("\n- ")); process.exitCode = 1; }
