import { useEffect, useRef } from "react";
import { money, photo, type Product } from "../catalog";
import { fly } from "../motion";
import { link } from "../router";
import { useShop } from "../store";
import { Icon } from "./Icon";

/** Phone only: tapping a product on the shelf shows it here, so the shopper keeps their place. */
export function Peek({ p, onClose }: { p: Product; onClose: () => void }) {
  const d = useRef<HTMLDialogElement>(null), add = useShop((s) => s.add);
  useEffect(() => { const el = d.current!; el.showModal(); return () => el.close(); }, []);
  return (
    <dialog className="peek" ref={d} aria-label={p.name} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === d.current) onClose(); }}>
      <div className="peek-in">
        <button type="button" className="icon-btn peek-x" onClick={onClose} aria-label="Close"><Icon n="close" /></button>
        <div className="peek-img"><img src={photo(p.id)} alt="" /></div>
        <h2>{p.name}</h2><p className="price">{money(p.price)}</p><p>{p.description}</p>
        <button type="button" className="btn" onClick={() => { fly(d.current?.querySelector(".peek-img img")); add(p.id); onClose(); }}>Add to basket</button>
        <a className="text-link" {...link(`/p/${p.id}`)}>See full details</a>
      </div>
    </dialog>
  );
}
