import { useEffect, useRef, useState } from "react";
import type { Item } from "../basket3d/layout";
import { isBouquet } from "../config/basket";
import { SHOP } from "../config/shop";
import { sharePath } from "../share";
import type { Look } from "../store";
import { Icon } from "./Icon";

/** Phones open their own share sheet (WhatsApp, Messages and so on). Everywhere else shows the link with a copy button. */
export function ShareButton({ items, look, className = "btn ghosted", label }: { items: Item[]; look: Look; className?: string; label?: string }) {
  const [url, setUrl] = useState(""), noun = isBouquet(look.variant) ? "bouquet" : "basket", text = `Have a look at this ${noun} I put together at ${SHOP.name}`;
  const open = async () => {
    const link = location.origin + sharePath(items, look);
    if (navigator.share && matchMedia("(pointer: coarse)").matches) try { await navigator.share({ title: SHOP.name, text, url: link }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    setUrl(link);
  };
  return <><button type="button" className={className} onClick={open} aria-label={label ? undefined : `Share this ${noun}`}><Icon n="share" s={18} />{label ?? "Share"}</button>{url && <ShareBox url={url} text={text} noun={noun} onClose={() => setUrl("")} />}</>;
}
function ShareBox({ url, text, noun, onClose }: { url: string; text: string; noun: string; onClose: () => void }) {
  const d = useRef<HTMLDialogElement>(null), box = useRef<HTMLInputElement>(null), [said, setSaid] = useState("");
  useEffect(() => { const el = d.current!; el.showModal(); return () => el.close(); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setSaid("Copied"); } catch { box.current?.select(); setSaid("Press Ctrl+C to copy"); } };
  return (
    <dialog className="share-box" ref={d} aria-labelledby="share-h" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === d.current) onClose(); }}>
      <div className="share-in">
        <button type="button" className="icon-btn share-x" onClick={onClose} aria-label="Close"><Icon n="close" /></button>
        <h2 id="share-h">Share this {noun}</h2><p>Anyone with the link sees it exactly as you arranged it, and can buy it or change it.</p>
        <div className="share-row"><input ref={box} readOnly value={url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} /><button type="button" className="btn" onClick={copy}><span aria-live="polite">{said || "Copy link"}</span></button></div>
        <a className="btn ghosted" href={`https://wa.me/?text=${encodeURIComponent(`${text}: ${url}`)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
      </div>
    </dialog>
  );
}
