const P: Record<string, string> = {
  share: "M12 15V4M8 7.500 12 3.500l4 4M7 11H5.500v9h13v-9H17", search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20", basket: "M7 10c0-4 2-6 5-6s5 2 5 6M3.5 10h17l-1.8 9H5.3z", menu: "M4 7h16M4 12h16M4 17h10",
  close: "M6 6l12 12M18 6 6 18", plus: "M12 5v14M5 12h14", minus: "M5 12h14", left: "M14.5 5.5 8 12l6.5 6.5", right: "M9.5 5.5 16 12l-6.5 6.5", pause: "M9 6v12M15 6v12", play: "M8 5.5v13l10-6.5z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13zM12 14.5v2", flower: "M12 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9.6 6.3C7 5 5.200 7.200 6.500 9.200c1 1.500 3.300 1.300 4 .2M14.400 6.300c2.600-1.300 4.400.9 3.100 2.900-1 1.500-3.300 1.300-4 .2M12 10v10M12 17c-2 0-3.500-1-4-3 2 0 3.500 1 4 3ZM12 18.500c2 0 3.500-1 4-3-2 0-3.500 1-4 3Z",
  truck: "M3 6.500h11v10H3zM14 10h4l3 3.200v3.300h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", back: "M8.500 5 4 9.500 8.500 14M4.500 9.500H15a5 5 0 0 1 0 10h-3.500", cash: "M3 7h18v10H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6 10v4M18 10v4",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7", turnl: "M7 8H3.5V4.5M4 8a8.5 8.5 0 1 1-.4 6", turnr: "M17 8h3.5V4.5M20 8a8.5 8.5 0 1 0 .4 6", tune: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.8v4.4M9 13.8v4.4", check: "M5 12.5 10 17.5 19.5 7",
};
export const Icon = ({ n, s = 20 }: { n: keyof typeof P | string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
);
