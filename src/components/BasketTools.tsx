import type { CSSProperties } from "react";
import { BASKETS, BOUQUETS, isBouquet, type ArrangeMode, type Holder } from "../config/basket";
import { byId } from "../catalog";
import { canBouquet, useShop } from "../store";
import { live } from "../drag";
import { Glide } from "./Glide";
import { Icon } from "./Icon";

function Styles({ list, label, locked = false }: { list: Holder[]; label: string; locked?: boolean }) {
  const look = useShop((s) => s.look), setLook = useShop((s) => s.setLook), v = list.find((x) => x.id === look.variant);
  return (
    <>
      <Glide className={"variants" + (locked ? " locked" : "")} role="radiogroup" aria-label={label}>{list.map((x) => <button type="button" role="radio" disabled={locked} aria-checked={x.id === look.variant} key={x.id} onClick={() => setLook({ variant: x.id, color: x.id === look.variant ? look.color : 0 })}><img src={`/baskets/${x.id}.avif`} alt="" width="96" height="72" /><span>{x.name}</span></button>)}</Glide>
      {v && <div className="colors" role="radiogroup" aria-label={`${v.name} colour`}>{v.colors.map((c, i) => <button type="button" role="radio" aria-checked={i === look.color} key={c.hex} title={c.name} aria-label={c.name} style={{ background: c.hex }} onClick={() => setLook({ color: i })} />)}<span>{v.colors[look.color]?.name}</span></div>}
    </>
  );
}
export const BasketStyles = () => <div className="tool"><Styles list={BASKETS} label="Basket" /></div>;

/** Always shows what bouquets there are, but they only work while everything chosen is a gift. */
export function BouquetStyles({ onGifts }: { onGifts: () => void }) {
  const items = useShop((s) => s.items), open = canBouquet(items), others = items.filter((i) => byId(i.pid)?.category !== "gifts").length;
  return (
    <div className="tool">
      {!open && <div className="lock"><Icon n="lock" s={18} /><p>{others ? `Bouquets are for gifts only. Take out ${others === 1 ? "the 1 item that isn't a gift" : `the ${others} items that aren't gifts`} to unlock them.` : "Add flowers, chocolates or a teddy to unlock bouquets."}{" "}<button type="button" className="text-link" onClick={onGifts}>Show gifts</button></p></div>}
      <Styles list={BOUQUETS} label="Bouquet" locked={!open} />
    </div>
  );
}

type Mode = { id: ArrangeMode; name: string; hint: string };
const HAND: Mode = { id: "free", name: "By hand", hint: "Everything stays where you put it." };
const BASKET_MODES: Mode[] = [
  { id: "rows", name: "Rows", hint: "Tallest at the back, everything visible." }, { id: "showcase", name: "Showcase", hint: "The biggest item in the middle, the rest fanned around it." },
  { id: "packed", name: "Packed", hint: "Close together and a little tilted, like a real shop." }, HAND,
];
const BOUQUET_MODES: Mode[] = [
  { id: "rows", name: "Dome", hint: "Teddies in front, chocolates beside them, flowers rising behind." }, { id: "showcase", name: "Fan", hint: "Everything spread out like an open fan." },
  { id: "packed", name: "Garden", hint: "Loose and uneven, as if freshly picked." }, HAND,
];
export function BasketArrange() {
  const look = useShop((s) => s.look), setLook = useShop((s) => s.setLook), hand = look.mode === "free", modes = isBouquet(look.variant) ? BOUQUET_MODES : BASKET_MODES;
  return (
    <div className="tool">
      <Glide className="modes" role="radiogroup" aria-label="Arrangement">{modes.map((m) => <button type="button" role="radio" aria-checked={m.id === look.mode} key={m.id} onClick={() => setLook({ mode: m.id })}>{m.name}</button>)}</Glide>
      <p className="hint">{modes.find((m) => m.id === look.mode)!.hint}</p>
      <label className="slide"><span>Item size</span><input type="range" min="0.7" max="1.3" step="0.05" style={{ "--at": `${(look.itemSize - 0.7) / (1.3 - 0.7) * 100}%` } as CSSProperties} value={look.itemSize} onChange={(e) => setLook({ itemSize: +e.target.value })} /></label>
      {hand ? <label className="check"><input type="checkbox" checked={look.snap} onChange={(e) => setLook({ snap: e.target.checked })} /><span>Snap to a grid</span></label>
        : <label className="slide"><span>Spacing</span><input type="range" min="0" max="1" step="0.05" style={{ "--at": `${(look.spacing - 0) / (1 - 0) * 100}%` } as CSSProperties} value={look.spacing} onChange={(e) => setLook({ spacing: +e.target.value })} /></label>}
      <div className="turn"><button type="button" onClick={() => live.stage?.turnBy(-19)}>Turn left</button><button type="button" onClick={() => live.stage?.faceFront()}>Front</button><button type="button" onClick={() => live.stage?.turnBy(19)}>Turn right</button></div>
    </div>
  );
}
