// The setting-out of the VA monogram, for the Company page. It is drawn the
// way an engineer draws a sheet, and Drawing.jsx plots it in that order, part by part as authored:
//
//   setting-out  the cap and base lines (t), the axis of each letter and the centre line of each stroke
//                (c). The centre lines of the V meet on its axis near its foot, those of the A near its top.
//   members      the four strokes, traced from the brand's own outlines (logo-paths.js) as object lines,
//                the amber stroke in amber.
//   dimension    the lean of the amber stroke, measured on its outer edge at the foot: 29.5 degrees off
//                the vertical, the angle the stroke marker, the course line and the hatching are drawn at.
//
// The caption says "Scale: NTS" (not to scale): no length is given, only the angle, which holds at any size.
// The one figure in a drawing on this site; it is set like the digit of a balloon (`.n` in index.css).

import { SYMBOL } from "./logo-paths";

/** Frame units for one unit of the outlines, and where the mark lands in the 320 by 200 frame. */
const S = 0.2685;
const OX = 56.2;
const OY = 28;

// In the units of the outlines: the left and right of the mark, the top and the foot of the strokes.
const LEFT = 102.4;
const RIGHT = 856.92;
const CAP = 296.5;
const BASE = 728.3;

const X = (x) => OX + (x - LEFT) * S;
const Y = (y) => OY + (y - CAP) * S;
const n = (v) => Number(v.toFixed(1));

/** An outline moved into the frame. The paths use M, C, L and Z only, so the numbers come in pairs: x, then y. */
function place(d) {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (v) => {
    const out = i % 2 === 0 ? X(Number(v)) : Y(Number(v));
    i += 1;
    return String(n(out));
  });
}

// The two long edges of each stroke, [x1, y1, x2, y2], read from the corners of its outline.
const STROKES = {
  vLeft: { left: [102.416, 296.38, 263.79, 590.3], right: [214.347, 296.52, 320.007, 487.7] },
  vRight: { left: [458.9, 297.55, 282.91, 624.61], right: [570.8, 297.54, 338.793, 727.38] },
  aLeft: { left: [538.43, 428.77, 376.34, 728.3], right: [594.9, 530.84, 487.95, 728.28] },
  aRight: { left: [557.26, 393.48, 744.4, 728.19], right: [611.74, 294.74, 856.92, 728.36] },
};

/** Where an edge is at height y. */
const at = ([x1, y1, x2, y2], y) => x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
/** The centre line of a stroke, halfway between its edges at every height. */
const centre = (stroke) => (y) => (at(stroke.left, y) + at(stroke.right, y)) / 2;

/** Where the centre lines of two strokes meet. Both are straight, so one step of the secant finds it. */
function crossing(a, b) {
  const gap = (y) => centre(a)(y) - centre(b)(y);
  const y = CAP - (gap(CAP) * (BASE - CAP)) / (gap(BASE) - gap(CAP));
  return [centre(a)(y), y];
}

const segment = (cls, x1, y1, x2, y2) => `<path class="${cls}" d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}"/>`;
const centreLine = (stroke, y1, y2) => segment("c", X(centre(stroke)(y1)), Y(y1), X(centre(stroke)(y2)), Y(y2));

/** Setting-out lines run on past the cap and base lines, and a little past the point where two of them meet. */
const OVER = 14 / S;
const PAST = 5 / S;
const RUN = 16;

const V = crossing(STROKES.vLeft, STROKES.vRight);
const A = crossing(STROKES.aLeft, STROKES.aRight);

const settingOut =
  segment("t", X(LEFT) - RUN, Y(CAP), X(RIGHT) + RUN, Y(CAP)) +
  segment("t", X(LEFT) - RUN, Y(BASE), X(RIGHT) + RUN, Y(BASE)) +
  segment("c", X(V[0]), Y(CAP - OVER), X(V[0]), Y(BASE + OVER)) +
  segment("c", X(A[0]), Y(CAP - OVER), X(A[0]), Y(BASE + OVER)) +
  centreLine(STROKES.vLeft, CAP - OVER, V[1] + PAST) +
  centreLine(STROKES.vRight, CAP - OVER, V[1] + PAST) +
  centreLine(STROKES.aLeft, A[1] - PAST, BASE + OVER) +
  centreLine(STROKES.aRight, A[1] - PAST, BASE + OVER);

// Left to right: the two strokes of the V, then those of the A, the amber one last. SYMBOL lists them
// as amber, navy, the left leg of the A, the left arm of the V.
const members = [3, 1, 2, 0].map((i) => `<path class="${SYMBOL.paths[i].tone === "amber" ? "a" : "o"}" d="${place(SYMBOL.paths[i].d)}"/>`).join("");

// The lean, between a vertical line and the outer edge of the amber stroke carried on past its foot.
const [ex1, ey1, ex2, ey2] = STROKES.aRight.right;
const lean = Math.atan2(ex2 - ex1, ey2 - ey1);
const cx = X(ex2);
const cy = Y(ey2);
const ux = Math.sin(lean);
const uy = Math.cos(lean);
/** The radius of the dimension arc, how far the two lines run, and the gap they leave at the corner. */
const R = 30;
const REACH = R + 4;
const GAP = 2;

/** An open arrowhead whose point is (x, y), pointing along the unit vector (dx, dy). */
const head = (x, y, dx, dy, s = 2.6) => `M${n(x - s * (dx + dy))} ${n(y - s * (dy - dx))}L${n(x)} ${n(y)}L${n(x - s * (dx - dy))} ${n(y - s * (dy + dx))}`;

const end = [cx + R * ux, cy + R * uy];
const figure = `${((lean * 180) / Math.PI).toFixed(1)}°`;
const dimension =
  segment("t", cx, cy + GAP, cx, cy + REACH) +
  segment("t", cx + GAP * ux, cy + GAP * uy, cx + REACH * ux, cy + REACH * uy) +
  `<path class="t" d="M${n(cx)} ${n(cy + R)}A${R} ${R} 0 0 0 ${n(end[0])} ${n(end[1])}${head(cx, cy + R, -1, 0)}${head(end[0], end[1], uy, -ux)}"/>` +
  `<text class="n" x="${n(cx + (R + 9.5) * Math.sin(lean / 2))}" y="${n(cy + (R + 9.5) * Math.cos(lean / 2))}" dy="0.36em">${figure}</text>`;

export const monogram = {
  viewBox: "0 0 320 200",
  title: `Setting-out drawing of the VA monogram: the cap and base lines, the axis of each letter, the centre line of each stroke, and the lean of the amber stroke, ${figure.replace("°", " degrees")} off the vertical`,
  art: settingOut + members + dimension,
};
