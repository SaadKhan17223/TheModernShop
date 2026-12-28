/** Shop-wide settings. Change these, not the components. */
export const SHOP = {
  name: "The Modern Shop",
  /** The live address, used in link previews when the host doesn't supply one. */
  url: "https://themodernshop.vercel.app",
  currency: "Rs",
  delivery: { standard: 200, freeFrom: 5000, express: 450,
    /** "On a day you choose": earliest and latest, in days from today. Costs the same as standard. */
    chosenDay: { from: 5, to: 60 } },
  gift: { messageMax: 200 },
};

/** Order here is the order in the sidebar. `photo` is the product id used as the category picture. */
export const CATEGORIES = [
  { id: "gifts", name: "Gifts", photo: "red-rose-single-stem" },
  { id: "electronics", name: "Electronics", photo: "mini-bluetooth-speaker-red" },
  { id: "phones", name: "Phone accessories", photo: "car-phone-holder-red" },
  { id: "bags", name: "Bags", photo: "drawstring-backpack-off-white" },
  { id: "accessories", name: "Watches and wear", photo: "brown-dial-analogue-watch" },
  { id: "shoes", name: "Shoes", photo: "slip-on-knit-trainers-blue" },
  { id: "beauty", name: "Beauty", photo: "argan-oil-conditioner" },
  { id: "grocery", name: "Groceries", photo: "extra-virgin-olive-oil-250-ml" },
  { id: "kitchen", name: "Kitchen", photo: "oval-cast-iron-pot-light-pink" },
  { id: "home", name: "Home", photo: "round-ceramic-vase-blue-green" },
  { id: "sports", name: "Sports", photo: "medicine-ball-3-6-kg-red" },
  { id: "toys", name: "Toys and baby", photo: "blue-elephant-soft-toy-20-cm" },
  { id: "tools", name: "Tools", photo: "mini-hot-glue-gun-25-w" },
  { id: "stationery", name: "Stationery", photo: "ring-binders-4-colours" },
];

/** Light colour themes. The colours themselves live in src/styles.css under [data-theme]. */
export const THEMES = [
  { id: "pistachio", name: "Pistachio", swatch: "#cfe5c4" },
  { id: "sky", name: "Sky", swatch: "#c4def2" },
  { id: "blossom", name: "Blossom", swatch: "#f6cfda" },
  { id: "lemon", name: "Lemon", swatch: "#f7e59a" },
] as const;

/** Groups inside Gifts. A gift's `kind` also decides its place in a bouquet. */
export const GIFT_KINDS = [
  { id: "flower", name: "Flowers" },
  { id: "sweet", name: "Chocolates" },
  { id: "plush", name: "Teddies" },
];
