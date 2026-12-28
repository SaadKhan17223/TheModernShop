// Draws the basket and the product photos inside it. Photos are flat cards that always face the shopper;
// only the basket is real 3D. It draws frames only while something is moving.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BASKET, BOUQUET, isBouquet, type VariantId } from "../config/basket";
import { byId, photo } from "../catalog";
import { bouquetDims, dims, type Placed } from "./layout";
import { buildBasket, FLOOR, STEMS, TOPS } from "./models";

type Card = { uid: string; group: THREE.Group; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; shadow: THREE.Mesh; stem: THREE.Mesh; at: Placed; gone: boolean; held: boolean; wait: number };
const RAD = Math.PI / 180, clamp = THREE.MathUtils.clamp;
const loader = new THREE.TextureLoader(), textures = new Map<string, Promise<THREE.Texture>>();
function texture(pid: string) {
  let t = textures.get(pid);
  if (!t) { t = loader.loadAsync(photo(pid)).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; }); t.catch(() => textures.delete(pid)); textures.set(pid, t); }
  return t;
}

export class BasketStage {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  private world = new THREE.Group(); private model: THREE.Group | null = null; private cards = new Map<string, Card>();
  private raf = 0; private last = 0; private turn = 0; private turnTo = 0; private lift = 0; private hop = 0; private glow = 0; private glowTo = 0; private top = 2; private base = 0; private bouquet = false; private stems: { y: number; pinch: number } | null = null; private ground: THREE.Mesh;
  private rod = new THREE.CylinderGeometry(0.016, 0.016, 1, 6); private green = new THREE.MeshStandardMaterial({ color: "#6f9a5a", roughness: 0.7 }); private wood = new THREE.MeshStandardMaterial({ color: "#dcc39a", roughness: 0.8 }); private key = "";
  private blob: THREE.Texture; private env: THREE.WebGLRenderTarget; private ro: ResizeObserver; private ray = new THREE.Raycaster(); private dead = false;
  private halo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private up = new THREE.Vector3(0, 1, 0);
  /** New products stay hidden until this moment, while their photo is still flying in from the shelf. */
  arriveAt = 0;
  selected: string | null = null; onFrame: (() => void) | null = null;
  readonly still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.toneMapping = THREE.NoToneMapping;
    const pm = new THREE.PMREMGenerator(this.renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.05); pm.dispose();
    this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.5;
    const sun = new THREE.DirectionalLight("#fff6e8", 1.15); sun.position.set(-3, 6, 5); const fill = new THREE.DirectionalLight("#eaf3ff", 0.35); fill.position.set(5, 2, 3); this.scene.add(sun, fill, this.world);
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(38,42,40,.62)"); gr.addColorStop(0.55, "rgba(38,42,40,.26)"); gr.addColorStop(1, "rgba(38,42,40,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); this.blob = new THREE.CanvasTexture(c);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.5), new THREE.MeshBasicMaterial({ map: this.blob, transparent: true, depthWrite: false, opacity: 0.8 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0.05, -0.012, 0.1); ground.renderOrder = -5; this.scene.add(ground); this.ground = ground;
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.4), new THREE.MeshBasicMaterial({ map: this.blob, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); this.halo.rotation.x = -Math.PI / 2; this.halo.position.y = -0.01; this.halo.renderOrder = -6; this.scene.add(this.halo);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement!); this.resize();
  }

  private resize() {
    const p = this.canvas.parentElement!, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.frame(); this.draw(0);
  }
  private frame() {
    const t = Math.tan((this.camera.fov * RAD) / 2), high = this.top + (this.bouquet ? 0.1 : 0.34), wide = this.bouquet ? 3.1 : 3.95, d = Math.max(high / 2 / t, wide / 2 / t / this.camera.aspect) + 0.75, mid = this.top / 2 - 0.02, tilt = 17 * RAD;
    this.camera.position.set(0, mid + Math.sin(tilt) * d, Math.cos(tilt) * d); this.camera.lookAt(0, mid, 0); this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
  }

  setBasket(id: VariantId, hex: string) {
    if (this.key === id + hex) return; const first = !this.key; this.key = id + hex;
    if (this.model) { this.world.remove(this.model); this.model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mt = m.material as THREE.MeshStandardMaterial; mt.map?.dispose(); mt.dispose(); } }); }
    this.model = buildBasket(id, hex); this.world.add(this.model); this.top = TOPS[id]; this.base = FLOOR[id]; this.bouquet = isBouquet(id); this.stems = STEMS[id] ?? null; this.ground.scale.setScalar(this.bouquet ? 0.6 : 1); this.frame(); if (!first && !this.still) this.hop = 1; this.wake();
  }

  /** Brings the cards in line with the list. New ones drop in, missing ones fade out, moved ones glide. */
  setItems(list: Placed[], animate = true) {
    const seen = new Set<string>();
    list.forEach((it) => {
      seen.add(it.uid); let c = this.cards.get(it.uid);
      if (!c) { c = this.make(it); this.cards.set(it.uid, c); if (animate && !this.still) { c.group.position.set(it.x, this.base + it.y + 0.95, it.z); c.mesh.material.opacity = 0; } else this.snap(c); if (animate && !this.still) { if (this.arriveAt > performance.now()) c.wait = this.arriveAt; else this.hop = Math.max(this.hop, 0.6); } }
      c.gone = false; if (!c.held) c.at = it; else c.at = { ...it, x: c.at.x, y: c.at.y, z: c.at.z };
    });
    this.cards.forEach((c, uid) => { if (!seen.has(uid)) { c.gone = true; if (this.still) this.drop(uid); } }); this.wake();
  }
  private make(at: Placed): Card {
    const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, alphaTest: 0.03, toneMapped: false });
    const mesh = new THREE.Mesh(geo, m); mesh.userData.uid = at.uid; mesh.visible = false;
    texture(at.pid).then((t) => { m.map = t; m.needsUpdate = true; mesh.visible = true; this.wake(); }, () => {});
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.blob, transparent: true, depthWrite: false, opacity: 0.75 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012;
    const stem = new THREE.Mesh(this.rod, byId(at.pid)?.kind === "flower" ? this.green : this.wood); stem.visible = false;
    group.add(shadow, mesh); this.world.add(group, stem); return { uid: at.uid, group, mesh, shadow, stem, at, gone: false, held: false, wait: 0 };
  }
  private snap(c: Card) { c.group.position.set(c.at.x, this.base + c.at.y, c.at.z); c.mesh.scale.set(c.at.w, c.at.h, 1); c.mesh.rotation.z = -c.at.rot * RAD; }
  private drop(uid: string) { const c = this.cards.get(uid); if (!c) return; this.world.remove(c.group, c.stem); c.mesh.geometry.dispose(); c.mesh.material.dispose(); this.cards.delete(uid); }

  // ── pointer helpers ──
  private ndc(x: number, y: number) { const r = this.canvas.getBoundingClientRect(); return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); }
  hit(x: number, y: number): string | null {
    this.world.updateMatrixWorld(true); this.ray.setFromCamera(this.ndc(x, y), this.camera);
    const hits = this.ray.intersectObjects([...this.cards.values()].filter((c) => !c.gone).map((c) => c.mesh)).sort((a, b) => b.object.renderOrder - a.object.renderOrder);
    return (hits.find((h) => h.uv && this.solid(h.object as THREE.Mesh, h.uv)) ?? hits[0])?.object.userData.uid ?? null;
  }
  /** False when the point falls on a transparent part of the photo, so you grab the product you can see. */
  private solid(o: THREE.Mesh, uv: THREE.Vector2) {
    const t = (o.material as THREE.MeshBasicMaterial).map; if (!t?.image) return true;
    let a = t.userData.alpha as { w: number; h: number; d: Uint8ClampedArray } | undefined;
    if (!a) { const k = document.createElement("canvas"); k.width = 48; k.height = 48; const x = k.getContext("2d", { willReadFrequently: true })!; x.drawImage(t.image as HTMLImageElement, 0, 0, 48, 48); a = { w: 48, h: 48, d: x.getImageData(0, 0, 48, 48).data }; t.userData.alpha = a; }
    return a.d[(Math.min(47, Math.floor((1 - uv.y) * 48)) * 48 + Math.min(47, Math.floor(uv.x * 48))) * 4 + 3] > 40;
  }
  /** Is this point over the basket (or just above it, where products stick out)? */
  over(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom + 30) return false;
    const a = this.toScreen(-1.85, 0, 0.8), b = this.toScreen(1.85, 0, 0.8); return x > a.x && x < b.x;
  }
  private toScreen(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.camera), r = this.canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; }
  /** Bouquets are arranged like a picture: the product goes exactly where the pointer is, in front of the others. */
  private spotInBouquet(x: number, y: number, pid: string, snap: boolean, grab: { x: number; y: number }) {
    const A = BOUQUET.area, d = bouquetDims(pid), o = this.toScreen(0, this.base, A.front), unit = Math.abs(this.toScreen(1, this.base, A.front).x - o.x), g = BASKET.gridStep / 2;
    let wx = (x - o.x) / unit - grab.x * d.w, wy = (o.y - y) / (unit * 0.96) - grab.y * d.h;
    if (snap) { wx = Math.round(wx / g) * g; wy = Math.round(wy / g) * g; }
    return { x: clamp(wx, -A.halfWidth, A.halfWidth), y: clamp(wy, A.bottom, A.top), z: A.front };
  }
  /** Screen point → place in the basket. Low on screen = front, higher = back, higher still = lifted on top of others. */
  spot(x: number, y: number, pid: string, snap: boolean, grab = { x: 0, y: 0.5 }) {
    if (this.bouquet) return this.spotInBouquet(x, y, pid, snap, grab);
    const F = BASKET.floor, d = dims(pid), front = this.toScreen(0, this.base, F.zFront), back = this.toScreen(0, this.base, F.zBack), unit = Math.abs(this.toScreen(1, 0, 0).x - this.toScreen(0, 0, 0).x);
    const foot = y + d.h * grab.y * unit * 0.95, span = Math.max(8, front.y - back.y);
    let t = (front.y - foot) / span, px = (x - this.toScreen(0, 0, 0).x) / unit - grab.x * d.w;
    const z0 = F.zFront + (F.zBack - F.zFront) * clamp(t, 0, 1); let lift = clamp(((t - 1) * span) / unit, 0, BASKET.maxLift);
    const yaw = this.turn * RAD; let wx = px * Math.cos(yaw) - z0 * Math.sin(yaw) * 0.2, wz = z0;
    const g = BASKET.gridStep; if (snap) { wx = Math.round(wx / g) * g; wz = Math.round(wz / g) * g; lift = Math.round(lift / g) * g; }
    return { x: clamp(wx, -F.halfWidth, F.halfWidth), y: lift, z: clamp(wz, F.zBack, F.zFront) };
  }
  /** Where inside the product the shopper grabbed it: x from -0.5 to 0.5, y from 0 (foot) to 1 (top). */
  grabPoint(uid: string, x: number, y: number) {
    const c = this.cards.get(uid); if (!c) return { x: 0, y: 0.5 }; const b = this.box(uid)!; return { x: clamp((x - (b.left + b.right) / 2) / Math.max(1, b.right - b.left), -0.5, 0.5), y: clamp((b.bottom - y) / Math.max(1, b.bottom - b.top), 0, 1) };
  }
  box(uid: string) {
    const c = this.cards.get(uid); if (!c || c.gone) return null; const p = c.group.position.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.world.rotation.y);
    const a = this.toScreen(p.x - c.at.w / 2, p.y, p.z), b = this.toScreen(p.x + c.at.w / 2, p.y + c.at.h, p.z); return { left: a.x, right: b.x, top: b.y, bottom: a.y };
  }
  hold(uid: string, on: boolean) { const c = this.cards.get(uid); if (c) { c.held = on; this.wake(); } }
  moveTo(uid: string, p: { x: number; y: number; z: number }) { const c = this.cards.get(uid); if (c) { c.at = { ...c.at, ...p }; this.wake(); } }
  hide(uid: string, hidden: boolean) { const c = this.cards.get(uid); if (c && c.group.visible === hidden) { c.group.visible = !hidden; this.wake(); } }
  invite(on: boolean) { this.glowTo = on ? 1 : 0; this.wake(); }
  turnBy(deg: number) { this.turnTo = clamp(this.turnTo + deg, -BASKET.maxTurn, BASKET.maxTurn); this.wake(); }
  faceFront() { this.turnTo = 0; this.wake(); }

  // ── drawing ──
  wake() { if (!this.raf && !this.dead) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => { this.raf = 0; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.draw(dt)) this.raf = requestAnimationFrame(this.tick); };
  private draw(dt: number) {
    if (this.dead) return false;
    let busy = false; const k = this.still ? 1 : 1 - Math.exp(-dt * 13), near = (a: number, b: number, e = 0.002) => Math.abs(a - b) < e;
    this.turn += (this.turnTo - this.turn) * k; if (!near(this.turn, this.turnTo, 0.05)) busy = true; this.world.rotation.y = this.turn * RAD;
    this.glow += (this.glowTo - this.glow) * k; if (!near(this.glow, this.glowTo, 0.01)) busy = true; this.halo.material.opacity = this.glow * 0.8;
    if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.6); busy = true; } this.lift = Math.sin(this.hop * Math.PI) * 0.055; this.world.position.y = this.lift + this.glow * 0.03; this.world.scale.setScalar(1 + this.glow * 0.012);
    this.cards.forEach((c, uid) => {
      if (c.wait) { busy = true; if (performance.now() < c.wait && !c.gone) { c.group.visible = c.stem.visible = false; return; } c.wait = 0; c.group.visible = true; this.hop = Math.max(this.hop, 0.6); }
      const p = c.group.position, a = c.at, f = c.held && !this.still ? Math.min(1, k * 1.9) : k, ty = this.base + a.y + (c.held ? 0.06 : 0);
      p.x += (a.x - p.x) * f; p.y += (ty - p.y) * f; p.z += (a.z - p.z) * f;
      const s = c.mesh.scale, r = -a.rot * RAD, o = c.gone ? 0 : 1; if (s.x === 1 && s.y === 1) s.set(a.w, a.h, 1);
      s.x += (a.w - s.x) * k; s.y += (a.h - s.y) * k; c.mesh.rotation.z += (r - c.mesh.rotation.z) * k; c.mesh.material.opacity += (o - c.mesh.material.opacity) * k;
      c.group.rotation.y = -this.world.rotation.y; c.shadow.scale.set(a.w * 1.05, 0.42, 1); (c.shadow.material as THREE.MeshBasicMaterial).opacity = 0.75 * c.mesh.material.opacity * Math.max(0, 1 - a.y * 1.2);
      c.shadow.visible = !this.bouquet; c.stem.visible = !!this.stems && c.group.visible && c.mesh.visible && c.mesh.material.opacity > 0.5;
      if (this.stems && c.stem.visible) {
        const from = this.v1.set(p.x, p.y + a.h * 0.3, p.z - 0.03), to = this.v2.set(p.x * this.stems.pinch, this.stems.y, p.z * 0.3), len = from.distanceTo(to);
        c.stem.position.copy(from).add(to).multiplyScalar(0.5); c.stem.scale.y = len; c.stem.quaternion.setFromUnitVectors(this.up, from.sub(to).normalize());
      }
      c.shadow.position.y = 0.006 - p.y + this.base; const order = 10 + Math.round((p.z + 1) * 100) * 2 + (c.held ? 1 : 0); c.mesh.renderOrder = order; c.shadow.renderOrder = 5;
      if (c.gone && c.mesh.material.opacity < 0.03) { this.drop(uid); busy = true; return; }
      if (!near(p.x, a.x) || !near(p.y, ty) || !near(p.z, a.z) || !near(s.x, a.w) || !near(s.y, a.h) || !near(c.mesh.rotation.z, r) || !near(c.mesh.material.opacity, o, 0.01)) busy = true;
    });
    this.renderer.render(this.scene, this.camera); this.onFrame?.(); return busy;
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); [...this.cards.keys()].forEach((u) => this.drop(u)); this.env.dispose(); this.rod.dispose(); this.green.dispose(); this.wood.dispose(); this.renderer.dispose(); }
}
