import { VARIANTS, type ArrangeMode } from "../config/basket";
import { useShop } from "../store";
import { live } from "../drag";

export function BasketStyles() {
  const look = useShop((s) => s.look), setLook = useShop((s) => s.setLook), v = VARIANTS.find((x) => x.id === look.variant)!;
  return (
    <div className="tool">
      <div className="variants" role="radiogroup" aria-label="Basket">{VARIANTS.map((x) => <button type="button" role="radio" aria-checked={x.id === look.variant} key={x.id} onClick={() => setLook({ variant: x.id, color: x.id === look.variant ? look.color : 0 })}><img src={`/baskets/${x.id}.avif`} alt="" width="96" height="72" /><span>{x.name}</span></button>)}</div>
      <div className="colors" role="radiogroup" aria-label={`${v.name} colour`}>{v.colors.map((c, i) => <button type="button" role="radio" aria-checked={i === look.color} key={c.hex} title={c.name} aria-label={c.name} style={{ background: c.hex }} onClick={() => setLook({ color: i })} />)}<span>{v.colors[look.color].name}</span></div>
    </div>
  );
}
const MODES: { id: ArrangeMode; name: string; hint: string }[] = [
  { id: "rows", name: "Rows", hint: "Tallest at the back, everything visible." }, { id: "showcase", name: "Showcase", hint: "The biggest item in the middle, the rest fanned around it." },
  { id: "packed", name: "Packed", hint: "Close together and a little tilted, like a real shop." }, { id: "free", name: "By hand", hint: "Everything stays where you put it." },
];
export function BasketArrange() {
  const look = useShop((s) => s.look), setLook = useShop((s) => s.setLook), hand = look.mode === "free";
  return (
    <div className="tool">
      <div className="modes" role="radiogroup" aria-label="Arrangement">{MODES.map((m) => <button type="button" role="radio" aria-checked={m.id === look.mode} key={m.id} onClick={() => setLook({ mode: m.id })}>{m.name}</button>)}</div>
      <p className="hint">{MODES.find((m) => m.id === look.mode)!.hint}</p>
      <label className="slide"><span>Item size</span><input type="range" min="0.7" max="1.3" step="0.05" value={look.itemSize} onChange={(e) => setLook({ itemSize: +e.target.value })} /></label>
      {hand ? <label className="check"><input type="checkbox" checked={look.snap} onChange={(e) => setLook({ snap: e.target.checked })} /><span>Snap to a grid</span></label>
        : <label className="slide"><span>Spacing</span><input type="range" min="0" max="1" step="0.05" value={look.spacing} onChange={(e) => setLook({ spacing: +e.target.value })} /></label>}
      <div className="turn"><button type="button" onClick={() => live.stage?.turnBy(-19)}>Turn left</button><button type="button" onClick={() => live.stage?.faceFront()}>Front</button><button type="button" onClick={() => live.stage?.turnBy(19)}>Turn right</button></div>
    </div>
  );
}
