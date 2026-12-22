// The baskets. All five are built from code, so there are no model files to download.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { VariantId } from "../config/basket";

type V3 = [number, number, number];
export const H = 0.8;
const BOTTOM = { x: 1.36, z: 0.7 }, TOP = { x: 1.58, z: 0.86 };
const half = (t: number) => ({ x: BOTTOM.x + (TOP.x - BOTTOM.x) * t, z: BOTTOM.z + (TOP.z - BOTTOM.z) * t });

/** Point at u (0..1) around a rounded rectangle, with its outward direction. */
function around(u: number, hx: number, hz: number, r: number) {
  const sx = 2 * (hx - r), sz = 2 * (hz - r), arc = (Math.PI / 2) * r, total = 2 * (sx + sz) + 4 * arc;
  let d = (((u % 1) + 1) % 1) * total;
  const sides: [number, number, number, number, number, number][] = [[-sx / 2, hz, 1, 0, 0, 1], [hx, sz / 2, 0, -1, 1, 0], [sx / 2, -hz, -1, 0, 0, -1], [-hx, -sz / 2, 0, 1, -1, 0]];
  const corners: [number, number, number][] = [[sx / 2, sz / 2, Math.PI / 2], [sx / 2, -sz / 2, 0], [-sx / 2, -sz / 2, -Math.PI / 2], [-sx / 2, sz / 2, -Math.PI]];
  for (let i = 0; i < 4; i++) {
    const len = i % 2 ? sz : sx, [x, z, dx, dz, nx, nz] = sides[i];
    if (d <= len) return { x: x + dx * d, z: z + dz * d, nx, nz };
    d -= len;
    if (d <= arc) { const [cx, cz, a0] = corners[i], a = a0 - d / r; return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }; }
    d -= arc;
  }
  return { x: -sx / 2, z: hz, nx: 0, nz: 1 };
}
const tube = (pts: THREE.Vector3[], r: number, closed = false, seg = pts.length * 2, radial = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, radial, closed);
const rod = (a: V3, b: V3, r: number) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 7);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); return g;
};
const ring = (y: number, r: number, grow = 0, corner = 0.3, n = 72) => { const h = half(y / H); return tube(Array.from({ length: n }, (_, i) => { const p = around(i / n, h.x + grow, h.z + grow, corner); return new THREE.Vector3(p.x, y, p.z); }), r, true, n * 2, 8); };
const merged = (g: THREE.BufferGeometry[], m: THREE.Material) => { const all = g.map((x) => (x.index ? x.toNonIndexed() : x)); all.forEach((x) => { for (const k of Object.keys(x.attributes)) if (!["position", "normal", "uv"].includes(k)) x.deleteAttribute(k); }); const mesh = new THREE.Mesh(mergeGeometries(all), m); g.forEach((x) => x.dispose()); return mesh; };
const slab = (w: number, h: number, d: number, at: V3, ry = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.translate(...at); return g; };
const arch = (hx: number, y0: number, top: number, z: number, r: number, twist = 0) => tube(Array.from({ length: 49 }, (_, i) => { const a = Math.PI * (i / 48), s = Math.sin(a) ** 0.72, t = i * 0.85 + twist, k = twist !== 0 || r < 0.04 ? 0.026 : 0; return new THREE.Vector3(-Math.cos(a) * hx + Math.cos(t) * k, y0 + s * (top - y0), z + Math.sin(t) * k); }), r, false, 140, 8);

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...o });
const tone = (hex: string, l: number) => { const c = new THREE.Color(hex), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + l))); };

function wicker(hex: string) {
  const g = new THREE.Group(), stakes = 44, rows = 9, weave: THREE.BufferGeometry[][] = [[], []];
  for (let r = 0; r < rows; r++) {
    const y = 0.06 + (r / (rows - 1)) * (H - 0.12), h = half(y / H), n = stakes * 4;
    const pts = Array.from({ length: n }, (_, i) => { const p = around(i / n, h.x, h.z, 0.34), o = Math.cos((i / n) * stakes * Math.PI) * 0.034 * (r % 2 ? 1 : -1); return new THREE.Vector3(p.x + p.nx * o, y, p.z + p.nz * o); });
    weave[r % 2].push(tube(pts, 0.046, true, n * 1.5, 7));
  }
  const light = mat(hex, { roughness: 0.72 }), dark = mat(tone(hex, -0.07), { roughness: 0.75 });
  g.add(merged(weave[0], light), merged(weave[1], dark));
  g.add(merged(Array.from({ length: stakes }, (_, i) => { const a = around(i / stakes, BOTTOM.x, BOTTOM.z, 0.34), b = around(i / stakes, TOP.x, TOP.z, 0.34); return rod([a.x, 0, a.z], [b.x, H, b.z], 0.024); }), dark));
  // plaited rim and handle: strands wound round each other
  const rim = (ph: number) => tube(Array.from({ length: 200 }, (_, i) => { const p = around(i / 200, TOP.x + 0.01, TOP.z + 0.01, 0.34), a = i * (Math.PI * 2 * 30 / 200) + ph; return new THREE.Vector3(p.x + p.nx * Math.cos(a) * 0.036, H + Math.sin(a) * 0.036, p.z + p.nz * Math.cos(a) * 0.036); }), 0.042, true, 400, 7);
  g.add(merged([rim(0), arch(TOP.x, H - 0.1, 2.12, 0, 0.036, 0.01)], light), merged([rim(Math.PI), arch(TOP.x, H - 0.1, 2.12, 0, 0.036, Math.PI)], dark));
  const floor = new THREE.Mesh(new THREE.BoxGeometry(BOTTOM.x * 1.9, 0.03, BOTTOM.z * 1.85), dark); floor.position.y = 0.03; g.add(floor); return g;
}

function market(hex: string) {
  const g = new THREE.Group(), body = mat(hex, { roughness: 0.38, side: THREE.DoubleSide });
  const wall = (b: number, t: number) => {
    const s = new THREE.Shape(); s.moveTo(-b, 0); s.lineTo(b, 0); s.lineTo(t, H); s.lineTo(-t, H); s.closePath();
    const cols = Math.round((b * 2) / 0.17), cw = (b * 1.86) / cols;
    for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) {
      const y0 = 0.11 + r * 0.2, y1 = y0 + 0.145, k = 1 + ((t - b) / b) * (y0 / H), x = (-b * 0.93 + cw * (c + 0.5)) * k, w = cw * 0.31, q = new THREE.Path();
      q.moveTo(x - w, y0 + w); q.absarc(x, y0 + w, w, Math.PI, 0, false); q.lineTo(x + w, y1 - w); q.absarc(x, y1 - w, w, 0, Math.PI, false); q.closePath(); s.holes.push(q);
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 5 });
  };
  const parts: THREE.BufferGeometry[] = [], lx = Math.atan((TOP.z - BOTTOM.z) / H), lz = Math.atan((TOP.x - BOTTOM.x) / H);
  for (const s of [1, -1]) {
    const f = wall(BOTTOM.x, TOP.x); f.rotateX(lx); if (s < 0) f.rotateY(Math.PI); f.translate(0, 0, s * BOTTOM.z); parts.push(f);
    const e = wall(BOTTOM.z, TOP.z); e.rotateX(lz); e.rotateY((s * Math.PI) / 2); e.translate(s * BOTTOM.x, 0, 0); parts.push(e);
    for (const q of [1, -1]) parts.push(rod([s * BOTTOM.x, 0, q * BOTTOM.z], [s * (TOP.x + 0.01), H, q * (TOP.z + 0.01)], 0.045));
  }
  parts.push(slab(BOTTOM.x * 2, 0.035, BOTTOM.z * 2, [0, 0.017, 0]));
  g.add(merged(parts, body), merged([ring(H, 0.062, 0.03, 0.07)], mat(tone(hex, 0.04), { roughness: 0.34 })));
  // two swing handles, resting open against the short sides
  const steel = mat("#d5dbdd", { metalness: 0.85, roughness: 0.28 }), grip = mat(tone(hex, -0.12), { roughness: 0.5 });
  for (const s of [1, -1]) {
    const lean = 0.34, up = 0.82, y = H + Math.sin(Math.PI / 2 - lean) * up, x = s * (0.62 + Math.sin(lean) * up);
    g.add(merged([rod([s * 0.62, H, TOP.z + 0.03], [x, y, TOP.z * 0.62], 0.022), rod([s * 0.62, H, -TOP.z - 0.03], [x, y, -TOP.z * 0.62], 0.022), rod([x, y, -TOP.z * 0.62], [x, y, TOP.z * 0.62], 0.022)], steel));
    g.add(merged([rod([x, y, -0.33], [x, y, 0.33], 0.058)], grip));
  }
  return g;
}

function wire(hex: string) {
  const g = new THREE.Group(), m = mat(hex, { roughness: 0.3, metalness: 0.45 }), parts: THREE.BufferGeometry[] = [], n = 56;
  for (let r = 0; r <= 5; r++) parts.push(ring((r / 5) * H, r === 5 ? 0.034 : r === 0 ? 0.024 : 0.013, 0, 0.26));
  for (let i = 0; i < n; i++) { const a = around(i / n, BOTTOM.x, BOTTOM.z, 0.26), b = around(i / n, TOP.x, TOP.z, 0.26); parts.push(rod([a.x, 0, a.z], [b.x, H, b.z], 0.012)); }
  for (let i = -7; i <= 7; i++) { const x = (i / 7.4) * BOTTOM.x; parts.push(rod([x, 0, -BOTTOM.z], [x, 0, BOTTOM.z], 0.011)); }
  for (let i = -4; i <= 4; i++) { const z = (i / 4.6) * BOTTOM.z; parts.push(rod([-BOTTOM.x, 0, z], [BOTTOM.x, 0, z], 0.011)); }
  parts.push(arch(TOP.x, H, 1.98, 0, 0.041)); g.add(merged(parts, m));
  g.add(merged([tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.38 + 0.24 * (i / 12)); return new THREE.Vector3(-Math.cos(a) * TOP.x, H + Math.sin(a) ** 0.72 * (1.98 - H), 0); }), 0.066)], mat("#f3dcc0", { roughness: 0.7 })));
  return g;
}

function crate(hex: string) {
  const g = new THREE.Group();
  const grain = canvasTexture(512, 128, (c) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(110,70,30,${0.04 + ((i * 37) % 10) / 90})`; c.lineWidth = 0.6 + ((i * 13) % 5) / 3; c.beginPath(); const y = (i * 53) % 128; c.moveTo(0, y); for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 70 + i) * 4); c.stroke(); }
    for (const [x, y] of [[120, 40], [390, 88]]) { c.strokeStyle = "rgba(110,70,30,.35)"; for (let r = 2; r < 12; r += 3) { c.beginPath(); c.ellipse(x, y, r * 1.8, r, 0, 0, 7); c.stroke(); } }
  });
  const m = mat(hex, { map: grain, roughness: 0.8 }), post = mat(tone(hex, -0.06), { map: grain, roughness: 0.8 }), X = 1.5, Z = 0.8, hs = 0.215;
  const slats: THREE.BufferGeometry[] = [slab(X * 2, 0.05, Z * 2, [0, 0.03, 0])];
  for (let r = 0; r < 3; r++) { const y = 0.16 + r * 0.265; for (const s of [1, -1]) slats.push(slab(X * 2 + 0.1, hs, 0.05, [0, y, s * (Z + 0.025)]), slab(Z * 2, hs, 0.05, [s * (X + 0.02), y, 0], Math.PI / 2)); }
  const posts: THREE.BufferGeometry[] = []; for (const s of [1, -1]) for (const q of [1, -1]) posts.push(slab(0.11, 0.86, 0.11, [s * (X - 0.06), 0.43, q * (Z - 0.06)]));
  g.add(merged(slats, m), merged(posts, post));
  // rope handles
  const rope = mat("#efe0c2", { roughness: 0.9 });
  for (const s of [1, -1]) g.add(merged([tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return new THREE.Vector3(s * (X + 0.07 + Math.sin(a) * 0.16), 0.64 - Math.sin(a) * 0.12, -Math.cos(a) * 0.3); }), 0.034)], rope));
  const nails: THREE.BufferGeometry[] = []; for (const s of [1, -1]) for (let r = 0; r < 3; r++) for (const d of [-0.05, 0.05]) { const n = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8); n.rotateX(Math.PI / 2); n.translate(s * (X - 0.06), 0.16 + r * 0.265 + d, Z + 0.053); nails.push(n); }
  g.add(merged(nails, mat("#a99b86", { metalness: 0.6, roughness: 0.4 }))); return g;
}

function gift(hex: string) {
  const g = new THREE.Group(), X = 1.52, Z = 0.82, h = 0.74, t = 0.05;
  g.add(merged([slab(X * 2, 0.04, Z * 2, [0, 0.02, 0]), slab(X * 2, h, t, [0, h / 2, Z]), slab(X * 2, h, t, [0, h / 2, -Z]), slab(Z * 2, h, t, [X, h / 2, 0], Math.PI / 2), slab(Z * 2, h, t, [-X, h / 2, 0], Math.PI / 2)], mat(hex, { roughness: 0.82 })));
  // tissue paper standing up behind and beside the products
  const tissue = mat("#fffdf8", { roughness: 0.95, side: THREE.DoubleSide, flatShading: true, emissive: "#fff4f4", emissiveIntensity: 0.38 }), sheets: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const p = around(i / 26, X - 0.12, Z - 0.1, 0.1), front = p.nz > 0.6, up = front ? 0.12 : 0.3 + ((i * 37) % 10) / 45, w = 0.3, s = new THREE.BufferGeometry(), j = (k: number) => (((i * 71 + k * 29) % 17) / 17 - 0.5) * 0.12, tx = -p.nz, tz = p.nx;
    const P = [[-w, h - 0.25, 0], [w, h - 0.25, 0], [w * 0.75, h + up * 0.45, 0.07 + j(1)], [0, h + up, 0.12 + j(2)], [-w * 0.75, h + up * 0.4, 0.05 + j(3)], [0, h, -0.05]].map(([a, y, o]) => [p.x + tx * a + p.nx * o * 0.6, y, p.z + tz * a + p.nz * o * 0.6]);
    const idx = [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5]; s.setAttribute("position", new THREE.Float32BufferAttribute(idx.flatMap((k) => P[k]), 3)); s.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(30).fill(0), 2)); s.computeVertexNormals(); sheets.push(s);
  }
  g.add(merged(sheets, tissue));
  const satin = mat(tone(hex, -0.22), { roughness: 0.34 }), y = h * 0.5;
  const ribbon: THREE.BufferGeometry[] = [slab(X * 2 + 0.06, 0.15, 0.012, [0, y, Z + 0.032]), slab(X * 2 + 0.06, 0.15, 0.012, [0, y, -Z - 0.032]), slab(Z * 2 + 0.07, 0.15, 0.012, [X + 0.032, y, 0], Math.PI / 2), slab(Z * 2 + 0.07, 0.15, 0.012, [-X - 0.032, y, 0], Math.PI / 2)];
  for (const s of [1, -1]) {
    const loop = new THREE.TorusGeometry(0.15, 0.05, 10, 32); loop.scale(1.25, 0.8, 1.1); loop.rotateZ(s * 0.32); loop.translate(s * 0.2, y + 0.06, Z + 0.09); ribbon.push(loop, slab(0.1, 0.36, 0.014, [s * 0.1, y - 0.2, Z + 0.055], 0, 0));
  }
  const knot = new THREE.SphereGeometry(0.08, 16, 12); knot.translate(0, y + 0.02, Z + 0.1); ribbon.push(knot); g.add(merged(ribbon, satin)); return g;
}

const BUILD: Record<VariantId, (hex: string) => THREE.Group> = { wicker, market, wire, crate, gift };
/** Height of the surface products stand on. Solid baskets are padded up so the products show above the rim. */
export const FLOOR: Record<VariantId, number> = { wicker: 0.36, market: 0.3, wire: 0.04, crate: 0.34, gift: 0.36 };
export function buildBasket(id: VariantId, hex: string) {
  const g = BUILD[id](hex), y = FLOOR[id];
  if (y > 0.1) { const t = y / H, h = half(t), s = new THREE.Shape(), X = h.x - 0.05, Z = h.z - 0.05, r = id === "wicker" ? 0.3 : 0.06; s.moveTo(-X + r, -Z); s.lineTo(X - r, -Z); s.quadraticCurveTo(X, -Z, X, -Z + r); s.lineTo(X, Z - r); s.quadraticCurveTo(X, Z, X - r, Z); s.lineTo(-X + r, Z); s.quadraticCurveTo(-X, Z, -X, Z - r); s.lineTo(-X, -Z + r); s.quadraticCurveTo(-X, -Z, -X + r, -Z);
    const pad = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(id === "market" ? tone(hex, -0.03) : "#f6efe2", { roughness: 0.95, side: THREE.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.y = y - 0.02; g.add(pad); }
  return g;
}
/** How high each basket's handle reaches, so the camera can frame it. */
export const TOPS: Record<VariantId, number> = { wicker: 2.16, market: 1.85, wire: 2.02, crate: 1.85, gift: 1.85 };
