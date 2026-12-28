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

## Bouquets

When everything chosen is from the Gifts category (flowers, chocolates, teddies), the shopper can turn the basket into a bouquet: paper cone, layered wrap, hand-tied, hat box or glass vase, each in four colours. It can arrange itself (Dome, Fan, Garden) or be arranged by hand. With any other product in the basket, or nothing at all, bouquets are locked. Adding a non-gift to a bouquet moves everything back to the last basket, with undo.

The rule is `canBouquet` in `src/store.ts`. Styles, colours and gift sizes are in `src/config/basket.ts`, and the arrangements are in `src/basket3d/layout.ts`.

## Add your own products

1. Add a row to `catalog/products.csv`. `size_cm` is the longest side, and keeps products in proportion. Separate `details` with `;`. Gifts also need a `kind`: `flower`, `sweet` or `plush`, which decides their place in a bouquet. `credit` is optional and appears on the Photo credits page.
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

## Going back to an earlier look

The version before the visual redesign is saved as the branch `backup/v1-stable` (commit `4b3de18`). To look at it: `git switch backup/v1-stable`. To return to it for good, revert the redesign commit on `main` with `git revert <commit>` and push.

## Where things are

- `src/motion.ts`: page and theme transitions, and photos flying into the basket (all off for people who prefer reduced motion)
- `src/components/Shelf.tsx`: the endless shelf and its gestures
- `src/drag.ts`: drag and drop between shelf and basket
- `src/basket3d/`: basket models, automatic arrangements, 3D drawing
- `src/store.ts`: basket, look and orders, saved in the browser
- `src/pages/Checkout.tsx`: send orders to your own backend here

## Credits

Flower photos: photographers from the TensorFlow flower photos set ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)) and one public domain photo from Wikimedia Commons, each named in the `credit` column and on the Photo credits page.

Other sample product photos: [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html), credited to Amazon.com, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Backgrounds were removed and photos cropped, resized and converted. The `source` column in `catalog/products.csv` holds each original item id. Keep the Photo credits page while you use these photos. Brand names on packaging belong to their owners.

Fonts: Marcellus and Figtree (SIL Open Font License). 3D: three.js (MIT).

## Sharing, gifts and link previews

- **Share a basket:** the Share button turns the basket into a link (`src/share.ts`). The whole arrangement is inside the link, so no server or database is needed. Renaming a product's `id` breaks old links to it; the rest of that basket still opens.
- **Gifts:** message length and the earliest and latest "day you choose" are in `src/config/shop.ts`.
- **Link previews:** `npm run build` writes a page and a 1200x630 picture for every product, category and basket style (`scripts/previews.ts`). On Vercel the address is picked up by itself; elsewhere set `SITE_URL` or change `SHOP.url`. The pictures are JPEG because WhatsApp can't show AVIF. The shop never loads them.
- If you add a basket style, add its id to the first rewrite in `vercel.json` and run `node scripts/render-baskets.mjs`.
