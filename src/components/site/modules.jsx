import { useEffect, useRef } from "react";
import { useMotionValueEvent } from "framer-motion";
import { useStill } from "./still";
import { cx } from "./ui";

// Modules: square tiles on the page grid. The second motif of the site, after
// the course line. The rule: squares act on photographs, the
// course line acts on text.

/** A fixed scatter in [0, 1): the same squares land in the same order on every visit. */
export const scatter = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Modules across the box: 4 on phones, 8 on tablets, 12 on desktop, like the page grid. */
export const columnsFor = (width) => (width >= 1024 ? 12 : width >= 640 ? 8 : 4);

/** Fired on window when a layer that declares a header theme changes size. */
export const HEADER_THEME_EVENT = "vira:header-theme";

/** How far a square can fall behind its row, in rows. */
const RISE_SCATTER = 1.6;
/**
 * How much of the box the squares climb while it leaves the screen. The box
 * scrolls away as they rise, so half is enough: the ragged front stays inside
 * the part of the photograph that is still on screen for most of the way out,
 * and the last of the picture goes just before the box does.
 */
const RISE_REACH = 0.5;
/** Squares over [data-held] elements (tiles with content) land this many rows late. */
const HELD_DELAY = 1.5;

/**
 * A photograph dissolving into the page: page-coloured squares rise row by
 * row over the parent as `progress` (a motion value, 0 to 1) advances.
 *
 * Built straight in the DOM, not rendered: it is decoration and its geometry
 * depends on the size of the box it covers. Reduced motion never builds it.
 *
 * A second, invisible layer follows the rows the squares have reached and
 * declares the light header theme, so the navigation switches colour with them.
 */
export function RiseVeil({ progress, color = "#ffffff", className = "" }) {
  const layer = useRef(null);
  const front = useRef(null);
  const cells = useRef([]);
  const geometry = useRef({ key: "", size: 0, rows: 0, reached: -1 });
  const still = useStill();

  const paint = (p) => {
    const { size, rows } = geometry.current;
    // The row the squares have reached, counted from the bottom of the box.
    const level = p * (rows * RISE_REACH + RISE_SCATTER);
    cells.current.forEach((cell) => {
      const on = p > 0 && cell.at <= level;
      if (on === cell.on) return;
      cell.on = on;
      cell.el.style.opacity = on ? "1" : "0";
    });
    if (front.current) {
      // Every row the squares have started on. The header turns light as soon as the first
      // of them can reach it: its light bar is frosted, so it reads over what is left of the
      // picture, and the dark one does not read over the squares.
      const reached = p > 0 ? Math.min(rows, Math.floor(level) + 1) : 0;
      if (reached !== geometry.current.reached) {
        geometry.current.reached = reached;
        // Half a header taller: the header samples its middle, and should switch when the row touches its lower edge.
        front.current.style.height = reached ? `calc(${(reached * size).toFixed(2)}px + var(--header-h) / 2)` : "0px";
        // The header samples on scroll; after a jump it can sample before this layer has moved.
        window.dispatchEvent(new Event(HEADER_THEME_EVENT));
      }
    }
  };

  useEffect(() => {
    const el = layer.current;
    const box = el?.parentElement;
    if (still || !el || !box) return undefined;
    const build = () => {
      const width = box.clientWidth;
      const height = box.clientHeight;
      const cols = columnsFor(width);
      // Exactly a column wide, so the squares sit on the same grid as tiles laid out in CSS.
      const size = width / cols;
      if (!(size >= 16)) return;
      const rows = Math.ceil(height / size);
      const key = `${cols}x${rows}x${width}`;
      if (key === geometry.current.key) return;
      geometry.current = { key, size, rows, reached: -1 };
      el.replaceChildren();
      const held = Array.from(box.querySelectorAll("[data-held]")).map((node) => node.getBoundingClientRect());
      const origin = box.getBoundingClientRect();
      const list = [];
      for (let r = 0; r < rows; r += 1) {
        for (let k = 0; k < cols; k += 1) {
          const square = document.createElement("span");
          // One pixel over its neighbours: fractional sizes would leave hairlines.
          square.style.cssText = `left:${(k * size - 1).toFixed(2)}px;bottom:${(r * size - 1).toFixed(2)}px;width:${(size + 2).toFixed(2)}px;height:${(size + 2).toFixed(2)}px`;
          el.append(square);
          // In rows: its own row, plus how far it falls behind.
          let at = r + scatter(k * 13 + r * 7) * RISE_SCATTER;
          const x = origin.left + (k + 0.5) * size;
          const y = origin.bottom - (r + 0.5) * size;
          if (held.some((t) => x > t.left && x < t.right && y > t.top && y < t.bottom)) at += HELD_DELAY;
          list.push({ el: square, at, on: false });
        }
      }
      cells.current = list;
      paint(progress.get());
    };
    build();
    const observer = new ResizeObserver(build);
    observer.observe(box);
    return () => {
      observer.disconnect();
      el.replaceChildren();
      cells.current = [];
      geometry.current = { key: "", size: 0, rows: 0, reached: -1 };
    };
    // `paint` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, progress]);

  useMotionValueEvent(progress, "change", paint);

  if (still) return null;
  return (
    <>
      <div ref={layer} aria-hidden="true" className={cx("rise-veil", className)} style={{ "--veil": color }} />
      <div ref={front} aria-hidden="true" data-header-theme="light" className="pointer-events-none absolute inset-x-0 bottom-0 h-0" />
    </>
  );
}
