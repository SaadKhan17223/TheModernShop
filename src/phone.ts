import { useSyncExternalStore } from "react";
const q = matchMedia("(max-width: 900px)");
const sub = (f: () => void) => { q.addEventListener("change", f); return () => q.removeEventListener("change", f); };
/** True on phones and small tablets: the same breakpoint as the phone layout in styles.css. */
export const usePhone = () => useSyncExternalStore(sub, () => q.matches);
