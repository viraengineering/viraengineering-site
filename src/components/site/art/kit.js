// Pieces shared by the drawings of the software (art/*.js). Coordinates are units of the view box.
// The classes are those of the plant drawings (index.css, under ".plot"):
//   o  object line      t  thin line        d  dashed (proposed, not yet true)
//   a  amber: the one thing the product looks after      ad  amber dashed
//   w  white fill       af amber fill       of ink fill
//   k  a balloon: circle, digit and leader, keyed to rows of words outside the drawing. Drawn last.
// No words are drawn: words are HTML beside the drawing. Lines stand for them ("greek").

export const n = (v) => Number(v.toFixed(1));

export const rect = (cls, x, y, w, h) => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"/>`;
export const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;
export const circle = (cls, cx, cy, r) => `<circle class="${cls}" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`;

/** Lines that stand for words: [[x, y, length], ...]. */
export const greek = (lines, cls = "t") => path(cls, lines.map(([x, y, w]) => `M${n(x)} ${n(y)}h${n(w)}`).join(""));

/** A tick in a square of `s` units whose top left is (x, y). */
export const tick = (cls, x, y, s = 6) =>
  path(cls, `M${n(x + s * 0.18)} ${n(y + s * 0.55)}L${n(x + s * 0.42)} ${n(y + s * 0.8)}L${n(x + s * 0.84)} ${n(y + s * 0.22)}`);

/**
 * A record: a box with a short identifier and its words. `cls` draws the box ("o w" for a record that
 * is, "d" for one only proposed). `id` false leaves out the identifier. `check` puts a check box where
 * the identifier would be: false leaves it empty, a class ("a", "o") ticks it in that ink.
 */
export function record(x, y, w, h = 16, { cls = "o w", id = true, check } = {}) {
  const boxed = check !== undefined;
  const words = x + (id || boxed ? 18 : 6);
  const room = x + w - words - 6;
  const mid = y + h / 2;
  let mark = "";
  if (boxed) mark = rect("o w", x + 6, mid - 3, 6, 6) + (check ? tick(check, x + 6, mid - 3, 6) : "");
  else if (id) mark = path("o", `M${n(x + 5)} ${n(mid)}h8`);
  return (
    rect(cls, x, y, w, h) +
    mark +
    greek([
      [words, mid - 2.2, room],
      [words, mid + 2.2, room * 0.55],
    ])
  );
}

/** Sheets of one set, stacked: the front one at (x, y), each one behind up and to the right by `step`. */
export function stack(x, y, w, h, count = 3, step = 5) {
  let out = "";
  for (let i = count - 1; i >= 0; i--) out += rect("o w", x + i * step, y - i * step, w, h);
  return out;
}

/** A padlock `s` units wide, the top left of its body at (x, y). */
export function padlock(x, y, s = 10, cls = "o") {
  const h = s * 0.8;
  const arch = s * 0.62;
  const left = x + (s - arch) / 2;
  const rise = arch * 0.4;
  return (
    path(cls, `M${n(left)} ${n(y)}V${n(y - rise)}A${n(arch / 2)} ${n(arch / 2)} 0 0 1 ${n(left + arch)} ${n(y - rise)}V${n(y)}`) +
    rect(`${cls} w`, x, y, s, h) +
    path("t", `M${n(x + s / 2)} ${n(y + h * 0.3)}v${n(h * 0.4)}`)
  );
}

/**
 * A revision cloud: the scalloped outline a drawing puts around what changed. Arcs of about `r` units
 * along each edge of the box, all bulging outwards.
 */
export function cloud(cls, x, y, w, h, r = 4) {
  const across = Math.max(2, Math.round(w / (2 * r)));
  const down = Math.max(1, Math.round(h / (2 * r)));
  const sx = w / across;
  const sy = h / down;
  let d = `M${n(x)} ${n(y)}`;
  for (let i = 1; i <= across; i++) d += `A${n(sx / 2)} ${n(sx / 2)} 0 0 1 ${n(x + i * sx)} ${n(y)}`;
  for (let i = 1; i <= down; i++) d += `A${n(sy / 2)} ${n(sy / 2)} 0 0 1 ${n(x + w)} ${n(y + i * sy)}`;
  for (let i = 1; i <= across; i++) d += `A${n(sx / 2)} ${n(sx / 2)} 0 0 1 ${n(x + w - i * sx)} ${n(y + h)}`;
  for (let i = 1; i <= down; i++) d += `A${n(sy / 2)} ${n(sy / 2)} 0 0 1 ${n(x)} ${n(y + h - i * sy)}`;
  return path(cls, d);
}

/** The revision triangle of a drawing, `s` units wide, its base on y. */
export const triangle = (cls, x, y, s = 10) => path(cls, `M${n(x)} ${n(y)}L${n(x + s / 2)} ${n(y - s * 0.87)}L${n(x + s)} ${n(y)}Z`);

/** An arrow along x from x1 to x2 at y, its head at x2. */
export const arrow = (cls, x1, x2, y, head = 3) => {
  const dir = Math.sign(x2 - x1) || 1;
  return path(cls, `M${n(x1)} ${n(y)}H${n(x2)}M${n(x2 - dir * head)} ${n(y - head)}L${n(x2)} ${n(y)}L${n(x2 - dir * head)} ${n(y + head)}`);
};

/**
 * A balloon: the number `k` in a circle at (bx, by), with a leader to the point (px, py) on the part,
 * which it marks with a dot. Its key is the numbered list beside the drawing.
 */
export function balloon(k, bx, by, px, py, r = 7.5) {
  const dx = px - bx;
  const dy = py - by;
  const length = Math.hypot(dx, dy) || 1;
  const sx = bx + (dx / length) * r;
  const sy = by + (dy / length) * r;
  return (
    `<g class="k"><path d="M${n(sx)} ${n(sy)}L${n(px)} ${n(py)}"/>` +
    `<circle class="kd" cx="${n(px)}" cy="${n(py)}" r="1.4"/>` +
    `<circle cx="${n(bx)}" cy="${n(by)}" r="${n(r)}"/>` +
    `<text x="${n(bx)}" y="${n(by)}" dy="0.36em">${k}</text></g>`
  );
}

/** Joins the parts of a drawing, leaving out the balloons unless they are asked for. */
export const compose = (parts, balloons, keys) => parts.join("") + (balloons ? keys.join("") : "");
