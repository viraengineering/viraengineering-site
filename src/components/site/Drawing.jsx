import { useLayoutEffect, useRef } from "react";
import { ART } from "./art";
import { DRAWINGS, VIEW_BOX } from "./drawings";
import { monogram } from "./monogram";
import { useStill } from "./still";
import { cx, useReveal } from "./ui";

// Line drawings: the third motif of the site. Squares act on photographs, the course
// line acts on text, and line drawings are plotted.
//
// Two families share one look (classes under ".plot" in index.css):
//   drawings.js  the plant drawings (tunnel, gantry, dam, substation, ...)
//   art/         the drawings of the software: products and modules, with numbered balloons
// and one drawing stands on its own: monogram.js, the setting-out of the VA monogram (Company).
const OTHERS = { monogram };

/**
 * Plots a drawing when it comes on screen: every line draws itself, in the order it was authored,
 * and hatching, centre lines and balloons fade in. The animation only holds the lines back while it
 * runs; when it ends the drawing is simply the drawing, so nothing can be left half drawn.
 */
function usePlot(svg, state) {
  const still = useStill();
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el || state !== "play" || still || typeof el.animate !== "function") return undefined;
    const width = el.viewBox?.baseVal?.width || 320;
    const scale = el.getBoundingClientRect().width / width;
    const parts = Array.from(el.querySelectorAll(".o, .a, .b, .t, .d, .c, .h, .k, .n, .ad, .af, .of"));
    const step = Math.min(40, 1100 / Math.max(1, parts.length));
    const running = parts.map((part, i) => {
      const delay = i * step;
      const drawn = part.matches(".o, .a, .b") && typeof part.getTotalLength === "function";
      if (!drawn) return part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "backwards" });
      const length = Math.max(1, part.getTotalLength() * scale);
      const dash = `${length} ${length}`;
      return part.animate(
        [
          { strokeDasharray: dash, strokeDashoffset: length, fillOpacity: 0 },
          { strokeDasharray: dash, strokeDashoffset: 0, fillOpacity: 1 },
        ],
        { duration: Math.min(900, 320 + length * 1.1), delay, easing: "cubic-bezier(0.37, 0, 0.63, 1)", fill: "backwards" }
      );
    });
    return () => running.forEach((animation) => animation.cancel());
  }, [svg, state, still]);
}

/** Finds a drawing by name in either family. `balloons` asks a software drawing for its numbers. */
function lookUp(name, balloons) {
  const art = ART[name];
  if (art) return { title: art.title, viewBox: (balloons && art.balloonBox) || (art.viewBox ?? VIEW_BOX), markup: art.draw({ balloons, id: name }) };
  const plant = DRAWINGS[name] ?? OTHERS[name];
  if (plant) return { title: plant.title, viewBox: plant.viewBox ?? VIEW_BOX, markup: plant.art };
  return null;
}

/**
 * A drawing by name. `tone` "navy" draws white lines for navy bands. `title` overrides the
 * drawing's own accessible name. With `decorative` it is hidden from assistive technology,
 * for a drawing that repeats what the text next to it says.
 */
export function Drawing({ name, balloons = false, tone = "paper", title, decorative = false, className = "" }) {
  const svg = useRef(null);
  const [ref, state] = useReveal({ threshold: 0.3 });
  usePlot(svg, state);
  const drawing = lookUp(name, balloons);
  if (!drawing) return null;
  const label = decorative ? undefined : (title ?? drawing.title);
  return (
    <div ref={ref} className={cx("plot", className)} data-plot={state} data-tone={tone}>
      {/* Static markup authored in drawings.js and art/, not user content. */}
      <svg
        ref={svg}
        viewBox={drawing.viewBox}
        role={decorative ? undefined : "img"}
        aria-label={label}
        aria-hidden={decorative ? "true" : undefined}
        focusable="false"
        dangerouslySetInnerHTML={{ __html: drawing.markup }}
      />
    </div>
  );
}
