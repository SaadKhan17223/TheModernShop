# The Modern Shop

A light, everyday shop where you take products off an endless shelf and arrange them in a 3D basket. Shelf, basket and checkout share one screen on laptops and phones; everything else (category pages, search, product pages, cart, checkout) works like a normal online shop.

Demo only: checkout takes no payment and orders are saved in the visitor's browser. Prices and policies are samples.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npx playwright install chromium && npm test    # or CHROME=/path/to/chrome npm test
```

Node 22 or newer. On Vercel, use the Vite preset; `vercel.json` already handles the page addresses.

## Using the shop floor

| Do this | What happens |
| --- | --- |
| Drag the shelf left or right | Scrolls it, endlessly |
| Drag a product down, or press and hold it | Picks it up; let go over the basket to add it |
| Drag a product inside the basket | Moves it: down is front, up is back, higher still stacks it on top |
| Drag a product out of the basket | Removes it (with undo) |
| Click or tap a product on the shelf | Opens its page; on a phone, a quick look with an Add button |
| Tap a product in the basket | Tilt, resize or remove it |
| Drag beside the products | Turns the basket |

## Add your own products

1. Add a row to `catalog/products.csv`. `size_cm` is the longest side, and keeps products in proportion. Separate `details` with `;`.
2. Put the photo in `catalog/photos/`, named after the product id, for example `red-mug.jpg`. JPG, PNG, WebP, AVIF and TIFF work, on a white or transparent background.
3. Run `npm run catalog`.

White backgrounds are removed and each photo becomes two AVIF files (about 10 KB for the shelf, 42 KB for the product page). The page only ever holds the products on screen, so the shelf stays light as the catalogue grows. Once a photo is converted you can delete the original.

## Settings

| File | What it controls |
| --- | --- |
| `src/config/basket.ts` | Basket styles and colours, default placement, spacing, item sizes, grid snap, capacity |
| `src/config/shop.ts` | Shop name, delivery prices, categories, theme list |
| `src/styles.css` (top) | The four light colour themes |

To add a basket, write a builder in `src/basket3d/models.ts`, list it in `src/config/basket.ts`, then run `node scripts/render-baskets.mjs` for its picture.

## Where things are

- `src/components/Shelf.tsx`: the endless shelf and its gestures
- `src/drag.ts`: drag and drop between shelf and basket
- `src/basket3d/`: basket models, automatic arrangements, 3D drawing
- `src/store.ts`: basket, look and orders, saved in the browser
- `src/pages/Checkout.tsx`: send orders to your own backend here

## Credits

Sample product photos: [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html), credited to Amazon.com, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Backgrounds were removed and photos cropped, resized and converted. The `source` column in `catalog/products.csv` holds each original item id. Keep the Photo credits page while you use these photos. Brand names on packaging belong to their owners.

Fonts: Gabarito and Figtree (SIL Open Font License). 3D: three.js (MIT).
