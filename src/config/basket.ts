/**
 * Everything about the basket that you may want to tune.
 * Units: the inside of the basket is about 2.7 wide (x), 1.3 deep (z). x = 0, z = 0 is the middle of the floor,
 * +x is right, +z is towards the shopper.
 */
export type BouquetId = "cone" | "layered" | "handtied" | "hatbox" | "vase";
export type VariantId = "wicker" | "market" | "wire" | "crate" | "gift" | BouquetId;
export type Holder = { id: VariantId; name: string; colors: { name: string; hex: string }[] };
export type ArrangeMode = "rows" | "showcase" | "packed" | "free";

export const BASKETS: Holder[] = [
  { id: "wicker", name: "Wicker", colors: [{ name: "Straw", hex: "#dcb67c" }, { name: "Honey", hex: "#c48f52" }, { name: "White wash", hex: "#efe7da" }, { name: "Sage", hex: "#b3c6a0" }] },
  { id: "market", name: "Market", colors: [{ name: "Coral", hex: "#f48a75" }, { name: "Mint", hex: "#8fd3b6" }, { name: "Sky", hex: "#8cc1ea" }, { name: "Lemon", hex: "#f5d566" }] },
  { id: "wire", name: "Wire", colors: [{ name: "Rose", hex: "#eba3b0" }, { name: "Chrome", hex: "#cfd6da" }, { name: "Mint", hex: "#94cfb8" }, { name: "Brass", hex: "#dcba6e" }] },
  { id: "crate", name: "Crate", colors: [{ name: "Pine", hex: "#e6c793" }, { name: "Oak", hex: "#cda36a" }, { name: "White", hex: "#f2ede3" }, { name: "Blue wash", hex: "#b4cfe0" }] },
  { id: "gift", name: "Gift box", colors: [{ name: "Blush", hex: "#f8cdd6" }, { name: "Lilac", hex: "#d9cdf1" }, { name: "Mint", hex: "#c5e8d6" }, { name: "Butter", hex: "#fae9b0" }] },
];

export const BOUQUETS: (Holder & { id: BouquetId })[] = [
  { id: "cone", name: "Paper cone", colors: [{ name: "Blush", hex: "#f7c9d3" }, { name: "Kraft", hex: "#dcbc92" }, { name: "Sage", hex: "#c3d6b8" }, { name: "Sky", hex: "#bfdcf0" }] },
  { id: "layered", name: "Layered wrap", colors: [{ name: "Rose", hex: "#f3b6c4" }, { name: "Cream", hex: "#f5ead6" }, { name: "Lilac", hex: "#d8c8ee" }, { name: "Mint", hex: "#bfe3d2" }] },
  { id: "handtied", name: "Hand-tied", colors: [{ name: "Pink ribbon", hex: "#f09db0" }, { name: "Gold ribbon", hex: "#e0b95c" }, { name: "Blue ribbon", hex: "#8fbfe3" }, { name: "White ribbon", hex: "#f6f1ea" }] },
  { id: "hatbox", name: "Hat box", colors: [{ name: "Blush", hex: "#f9d3dc" }, { name: "Ivory", hex: "#f6eedf" }, { name: "Lilac", hex: "#ddd0f2" }, { name: "Butter", hex: "#f8e6a8" }] },
  { id: "vase", name: "Glass vase", colors: [{ name: "Aqua", hex: "#a9dcdc" }, { name: "Clear", hex: "#dfeaee" }, { name: "Rose", hex: "#f2bccb" }, { name: "Amber", hex: "#ecc98d" }] },
];
export const VARIANTS: Holder[] = [...BASKETS, ...BOUQUETS];
export const isBouquet = (id: VariantId) => BOUQUETS.some((b) => b.id === id);

export const BOUQUET = {
  /** Bouquets unlock only while everything chosen is from this category. */
  category: "gifts",
  /** Space above the wrap: x from -halfWidth to halfWidth, y from bottom (tucked into the wrap) to top. */
  area: { halfWidth: 1.2, bottom: -0.35, top: 1.5, back: -0.34, front: 0.34 },
  /** Size of each kind of gift compared with a basket. Teddies are the centrepiece. */
  scale: { flower: 0.98, sweet: 0.8, plush: 1.2 } as Record<string, number>,
};

export const BASKET = {
  /** What a new shopper starts with. */
  defaults: {
    variant: "wicker" as VariantId,
    color: 0,
    mode: "rows" as ArrangeMode,
    /** 0 = products touch, 1 = as much air as the basket allows. */
    spacing: 0.4,
    /** Multiplies every product. 0.7 to 1.3 works. */
    itemSize: 1,
    /** Snap to a grid while dragging inside the basket. */
    snap: false,
  },
  /** The most units one basket can hold. */
  maxItems: 30,
  /** Where products may stand on the basket floor. */
  floor: { halfWidth: 1.22, zBack: -0.5, zFront: 0.42 },
  /** How high a product can be lifted to sit on top of others. */
  maxLift: 0.75,
  gridStep: 0.25,
  /** Tilt used by the "packed" arrangement, in degrees. */
  packedTilt: 13,
  /** Smallest and largest product height or width, before itemSize. */
  size: { min: 0.62, max: 1.32 },
  /** How far the shopper can turn the basket, in degrees. */
  maxTurn: 38,
};
