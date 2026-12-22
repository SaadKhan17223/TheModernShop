const P: Record<string, string> = {
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20", basket: "M7 10c0-4 2-6 5-6s5 2 5 6M3.5 10h17l-1.8 9H5.3z", menu: "M4 7h16M4 12h16M4 17h10",
  close: "M6 6l12 12M18 6 6 18", plus: "M12 5v14M5 12h14", minus: "M5 12h14", left: "M14.5 5.5 8 12l6.5 6.5", right: "M9.5 5.5 16 12l-6.5 6.5", pause: "M9 6v12M15 6v12", play: "M8 5.5v13l10-6.5z",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7", turnl: "M7 8H3.5V4.5M4 8a8.5 8.5 0 1 1-.4 6", turnr: "M17 8h3.5V4.5M20 8a8.5 8.5 0 1 0 .4 6", tune: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.8v4.4M9 13.8v4.4", check: "M5 12.5 10 17.5 19.5 7",
};
export const Icon = ({ n, s = 20 }: { n: keyof typeof P | string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
);
