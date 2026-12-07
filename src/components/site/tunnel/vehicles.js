// The vehicles of the camera view, built from a few measurements each.
//
// A body is a skin: a cross-section, given for the right half and mirrored, is
// carried along the length of the vehicle and changes as it goes. The section
// is the smooth curve a handful of control points draw, so a body has no flat
// facets and its corners are rounded as pressed steel is. Lamps, number plates
// and trim are not built: they are marked on the finished skin (MARKS) and the
// view paints them, sharp at any distance. The camera only ever sees these
// vehicles from behind and above, so that is where the detail is.
//
// Model space, in metres: the origin is on the road under the middle of the
// tail, x to the right, y up, z towards the nose.

import { FLEET } from "./scene";

export const MAT = { paint: 0, glass: 1, trim: 2, tyre: 3, rim: 4, tail: 5, turn: 6, stop: 7, plate: 8, under: 9, panel: 10, marker: 11, chrome: 12, reflex: 13, mirror: 14 };
/** Floats per vertex: position, normal, material. */
export const STRIDE = 7;
/** Half the width of a number plate. */
export const PLATE_HALF = 0.186;

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** A smooth curve through [x, y] keys that never overshoots them (monotone cubic). */
function curve(keys) {
  const n = keys.length;
  const d = [];
  const m = [];
  for (let i = 0; i < n - 1; i += 1) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i += 1) {
    if (i === 0) m.push(d[0]);
    else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  }
  return (x) => {
    if (x <= keys[0][0]) return keys[0][1];
    if (x >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (x > keys[i + 1][0]) i += 1;
    const h = keys[i + 1][0] - keys[i][0];
    const t = (x - keys[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * keys[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/**
 * Where to cut a body into sections: at every mark, no further apart than
 * `step` allows there, and closer wherever `shape` changes quickly, so that a
 * steep tail or a tight corner is drawn round and not in two flat pieces.
 * `coarse` thins all of it out, for a vehicle seen from far off.
 */
function stations(marks, step, shape, coarse = 1) {
  const sorted = [...marks].sort((a, b) => a - b);
  const last = sorted[sorted.length - 1];
  const apart = coarse > 1 ? 0.012 * coarse : 0.004;
  const keep = [sorted[0]];
  for (const z of sorted) if (z - keep[keep.length - 1] > apart && last - z > apart) keep.push(z);
  keep.push(last);
  let out = [];
  for (let i = 0; i < keep.length - 1; i += 1) {
    const n = Math.max(1, Math.ceil((keep[i + 1] - keep[i]) / (coarse * step((keep[i] + keep[i + 1]) / 2)) - 1e-6));
    for (let k = 0; k < n; k += 1) out.push(lerp(keep[i], keep[i + 1], k / n));
  }
  out.push(keep[keep.length - 1]);
  for (let pass = 0; pass < 6; pass += 1) {
    const finer = [out[0]];
    for (let i = 1; i < out.length; i += 1) {
      const a = shape(out[i - 1]);
      const b = shape(out[i]);
      const change = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
      if (change > 0.045 * coarse && out[i] - out[i - 1] > 0.009 * coarse) finer.push((out[i - 1] + out[i]) / 2);
      finer.push(out[i]);
    }
    if (finer.length === out.length) break;
    out = finer;
  }
  return out;
}

function vertex(out, p, n, material) {
  out.push(p[0], p[1], p[2], n[0], n[1], n[2], material);
}

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/**
 * The curve a row of control points draws (a uniform cubic B-spline), from
 * the first to the last, both of which lie on the centre line: the curve
 * crosses it squarely. `cuts[j]` is how many pieces the stretch between
 * control points j and j + 1 is drawn in.
 */
function drawn(control, cuts) {
  const n = control.length;
  const at = (i) => {
    if (i < 0) return [-control[-i][0], control[-i][1]];
    if (i >= n) return [-control[2 * n - 2 - i][0], control[2 * n - 2 - i][1]];
    return control[i];
  };
  const out = [];
  for (let j = 0; j < n - 1; j += 1) {
    const a = at(j - 1);
    const b = at(j);
    const c = at(j + 1);
    const d = at(j + 2);
    const pieces = cuts[j];
    for (let q = 0; q < pieces + (j === n - 2 ? 1 : 0); q += 1) {
      const t = q / pieces;
      const t2 = t * t;
      const t3 = t2 * t;
      const ka = ((1 - t) * (1 - t) * (1 - t)) / 6;
      const kb = (3 * t3 - 6 * t2 + 4) / 6;
      const kc = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6;
      const kd = t3 / 6;
      out.push([ka * a[0] + kb * b[0] + kc * c[0] + kd * d[0], ka * a[1] + kb * b[1] + kc * c[1] + kd * d[1]]);
    }
  }
  out[0][0] = 0;
  out[out.length - 1][0] = 0;
  return out;
}

/**
 * Carries a cross-section along z.
 * @param {number[]} zs the stations
 * @param {(z: number) => number[][]} section the right half of the section at z, from bottom centre round to top centre
 * @param {(j: number, z: number) => number} material for piece j of the half section, at the middle of a span; negative leaves it out
 */
function loft(out, zs, section, material) {
  const rings = zs.map((z) => {
    const half = section(z);
    const ring = half.map(([x, y]) => [x, y, z]);
    for (let j = half.length - 2; j >= 1; j -= 1) ring.push([-half[j][0], half[j][1], z]);
    return ring;
  });
  const k = rings[0].length / 2 + 1;
  const m = rings[0].length;
  const normals = rings.map((ring, i) =>
    ring.map((p, s) => {
      const a = ring[(s + m - 1) % m];
      const b = ring[(s + 1) % m];
      const before = rings[Math.max(0, i - 1)][s];
      const after = rings[Math.min(rings.length - 1, i + 1)][s];
      const r = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = [after[0] - before[0], after[1] - before[1], after[2] - before[2]];
      const n = [r[1] * l[2] - r[2] * l[1], r[2] * l[0] - r[0] * l[2], r[0] * l[1] - r[1] * l[0]];
      return Math.hypot(n[0], n[1], n[2]) > 1e-9 ? normalize(n) : null;
    })
  );
  // Where a section closes to nothing it has no direction of its own: it takes its neighbour's.
  for (let i = 0; i < rings.length; i += 1)
    for (let s = 0; s < m; s += 1)
      if (!normals[i][s]) normals[i][s] = (normals[i + 1] && normals[i + 1][s]) || (normals[i - 1] && normals[i - 1][s]) || [0, 1, 0];
  const face = (a, b, c, na, nb, nc, id) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-9) return;
    vertex(out, a, na, id);
    vertex(out, b, nb, id);
    vertex(out, c, nc, id);
  };
  for (let i = 0; i < rings.length - 1; i += 1) {
    const z = (zs[i] + zs[i + 1]) / 2;
    for (let s = 0; s < m; s += 1) {
      const t = (s + 1) % m;
      const id = material(s < k - 1 ? s : m - s - 1, z);
      if (id < 0) continue;
      face(rings[i][s], rings[i][t], rings[i + 1][t], normals[i][s], normals[i][t], normals[i + 1][t], id);
      face(rings[i][s], rings[i + 1][t], rings[i + 1][s], normals[i][s], normals[i + 1][t], normals[i + 1][s], id);
    }
  }
  return rings;
}

/** A loft whose section is the curve drawn by control points. `material` is asked by the stretch between two of them. */
function skin(out, zs, control, cuts, material) {
  const stretch = [];
  cuts.forEach((pieces, j) => {
    for (let q = 0; q < pieces; q += 1) stretch.push(j);
  });
  return loft(
    out,
    zs,
    (z) => drawn(control(z), cuts),
    (piece, z) => material(stretch[piece], z)
  );
}

/** Closes the end of a loft with a flat face. `facing` is -1 for a tail, 1 for a nose. */
function cap(out, ring, facing, material) {
  const c = [0, 0, ring[0][2]];
  for (const p of ring) c[1] += p[1] / ring.length;
  const n = [0, 0, facing];
  for (let s = 0; s < ring.length; s += 1) {
    vertex(out, c, n, material);
    vertex(out, ring[s], n, material);
    vertex(out, ring[(s + 1) % ring.length], n, material);
  }
}

function quad(out, a, b, c, d, material) {
  const n = normalize([
    (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
    (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
    (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]),
  ]);
  for (const p of [a, b, c, a, c, d]) vertex(out, p, n, material);
}

function box(out, x0, x1, y0, y1, z0, z1, material, top = material) {
  quad(out, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], material); // tail
  quad(out, [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], material); // nose
  quad(out, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], material); // right
  quad(out, [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], material); // left
  quad(out, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], top); // top
  quad(out, [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], MAT.under); // underside
}

/** A flat patch facing backwards, at depth z. */
function rear(out, x0, x1, y0, y1, z, material) {
  quad(out, [x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z], material);
}

/** The same patch on both sides of the vehicle. */
function rears(out, x0, x1, y0, y1, z, material) {
  rear(out, x0, x1, y0, y1, z, material);
  rear(out, -x1, -x0, y0, y1, z, material);
}

/** A flat patch on the side of the vehicle (side is 1 for the right, -1 for the left). */
function flank(out, side, x, z0, z1, y0, y1, material) {
  const X = side * x;
  if (side > 0) quad(out, [X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1], material);
  else quad(out, [X, y0, z1], [X, y1, z1], [X, y1, z0], [X, y0, z0], material);
}

/** A disc on the side of the vehicle, about the point (z, y). */
function disc(out, side, x, z, y, r, material, from = 0, to = Math.PI * 2, N = 24) {
  const n = [side, 0, 0];
  for (let i = 0; i < N; i += 1) {
    const a0 = from + ((to - from) * i) / N;
    const a1 = from + ((to - from) * (i + 1)) / N;
    vertex(out, [side * x, y, z], n, material);
    vertex(out, [side * x, y + Math.sin(a0) * r, z + Math.cos(a0) * r], n, material);
    vertex(out, [side * x, y + Math.sin(a1) * r, z + Math.cos(a1) * r], n, material);
  }
}

/** A wheel on the axle at height r: tread, the outer wall of the tyre with the rim on it, and its back. */
function wheel(out, side, x, z, r, width, N = 24) {
  const outer = side * x;
  const inner = side * (x - width);
  for (let i = 0; i < N; i += 1) {
    const a0 = (i / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;
    const p0 = [Math.cos(a0), Math.sin(a0)];
    const p1 = [Math.cos(a1), Math.sin(a1)];
    const at = (x_, p, rr) => [x_, r + p[1] * rr, z + p[0] * rr];
    // tread, shaded round
    const n0 = [0, p0[1], p0[0]];
    const n1 = [0, p1[1], p1[0]];
    vertex(out, at(inner, p0, r), n0, MAT.tyre);
    vertex(out, at(outer, p0, r), n0, MAT.tyre);
    vertex(out, at(outer, p1, r), n1, MAT.tyre);
    vertex(out, at(inner, p0, r), n0, MAT.tyre);
    vertex(out, at(outer, p1, r), n1, MAT.tyre);
    vertex(out, at(inner, p1, r), n1, MAT.tyre);
    // the back of the wheel, seen under the vehicle from behind
    const back = [-side, 0, 0];
    for (const p of [at(inner, p0, r), at(inner, p1, r), [inner, r, z]]) vertex(out, p, back, MAT.tyre);
  }
  disc(out, side, x, z, r, r, MAT.tyre, 0, Math.PI * 2, N);
  disc(out, side, x + 0.003, z, r, r * 0.66, MAT.rim, 0, Math.PI * 2, N);
  if (N > 8) disc(out, side, x + 0.005, z, r, r * 0.16, MAT.trim, 0, Math.PI * 2, N / 2);
}

/** Wheels on both sides at each axle, standing a little proud of the flank, each in the dark of its arch. */
function wheels(out, x, zs, r, width, arch = 0.07, N = 24) {
  for (const z of zs)
    for (const side of [1, -1]) {
      if (arch) disc(out, side, x - 0.003, z, r, r + arch, MAT.trim, 0, Math.PI, N / 2);
      wheel(out, side, x, z, r, width, N);
    }
}

/** Door mirrors: a rounded pod each side on a short arm, its glass to the rear. */
function mirrors(out, from, to, y, z) {
  // along the arm: how far out, and how big the pod is there
  const shape = [[0, 0.45], [0.2, 0.5], [0.38, 0.9], [0.55, 1], [0.8, 1], [0.93, 0.78], [1, 0.3]];
  const N = 12;
  for (const side of [1, -1]) {
    const rings = shape.map(([t, k]) => {
      const x = side * lerp(from, to, t);
      const ring = [];
      for (let i = 0; i < N; i += 1) {
        const a = (i / N) * Math.PI * 2;
        const n = normalize([0, Math.sin(a) / 0.066, Math.cos(a) / 0.05]);
        ring.push({ p: [x, y + 0.066 + Math.sin(a) * 0.066 * k, z + 0.05 + Math.cos(a) * 0.05 * k], n, back: Math.cos(a) < -0.45 });
      }
      return ring;
    });
    for (let i = 0; i < rings.length - 1; i += 1)
      for (let j = 0; j < N; j += 1) {
        const a = rings[i][j];
        const b = rings[i][(j + 1) % N];
        const c = rings[i + 1][(j + 1) % N];
        const d = rings[i + 1][j];
        const glass = i >= 2 && i <= 4 && a.back && b.back ? MAT.mirror : MAT.paint;
        for (const v of [a, b, c, a, c, d]) vertex(out, v.p, v.n, glass);
      }
    // the tip
    const tip = rings[rings.length - 1];
    for (let j = 0; j < N; j += 1) for (const v of [tip[j], tip[(j + 1) % N], { p: [side * to, y + 0.066, z + 0.05], n: [side, 0, 0] }]) vertex(out, v.p, v.n, MAT.paint);
  }
}

/** The aerial: a fin on the roof, tall at the back. */
function fin(out, y, z) {
  const a = [-0.02, y - 0.02, z];
  const b = [0.02, y - 0.02, z];
  const top = [0, y + 0.055, z + 0.012];
  const front = [0, y - 0.02, z + 0.17];
  for (const [p, q, r] of [
    [a, b, top],
    [b, front, top],
    [front, a, top],
  ]) {
    const n = normalize([(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])]);
    const facing = n[1] < -0.2 ? [-n[0], -n[1], -n[2]] : n;
    for (const v of [p, q, r]) vertex(out, v, facing, MAT.paint);
  }
}

/**
 * A car: one skin from bumper to bumper. Up the flank to the waist, over the
 * shoulder, up the glass of the cabin where there is one, over the roof.
 * Where there is no cabin the same points lie down as the boot or the bonnet.
 */
function car(spec, detail = 0) {
  const out = [];
  const coarse = [1, 2.2, 5][detail];
  const sides = [24, 12, 8][detail];
  const L = spec.length;
  const half = curve(spec.half);
  const floor = curve(spec.floor);
  const waist = curve(spec.waist);
  const roof = curve(spec.roof);
  const from = spec.roof[0][0];
  const to = spec.roof[spec.roof.length - 1][0];
  const flat = 0.02; // how far the boot and the bonnet rise to the middle
  const arched = 0.052; // and the roof and the glass
  /** How far the cabin stands above the waist at z. */
  const rise = (z) => (z > from && z < to ? Math.max(0, roof(z) - waist(z)) : 0);
  const control = (z) => {
    const w = half(z);
    const f = floor(z);
    const b = waist(z);
    const g = rise(z);
    const h = b - f;
    const k = smooth(g / 0.4);
    const wb = w - 0.075; // the foot of the glass, in from the shoulder
    const wt = lerp(wb - 0.1, spec.crown, k); // the roof rail
    const camber = lerp(flat, arched, k);
    const up = (x) => camber * (1 - (x / wb) * (x / wb));
    const drop = camber - flat; // the roof line is the middle of the roof: its edges are lower
    const x8 = (wb + wt) / 2 + 0.012 * k;
    const x10 = wt - lerp(0.12, 0.07, k);
    return [
      [0, f],
      [w - 0.3, f],
      [w - 0.09, f + 0.012],
      [w - 0.012, f + 0.13 * h + 0.02],
      [w, f + 0.45 * h],
      [w - 0.012, f + 0.8 * h],
      [w - 0.035, b - 0.012],
      [wb, b + 0.004],
      [x8, b + 0.5 * g + up(x8) - 0.5 * drop],
      [wt, b + g - 0.03 * k + up(wt) - drop],
      [x10, b + g + up(x10) - drop],
      [x10 / 2, b + g + up(x10 / 2) - drop],
      [0, b + g + camber - drop],
    ];
  };
  const CUTS = [
    [1, 1, 2, 2, 2, 2, 3, 2, 2, 3, 3, 3],
    [1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 2, 2],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ][detail];

  const marks = [0, L];
  for (const keys of [spec.half, spec.floor, spec.waist, spec.roof]) for (const [z] of keys) marks.push(z);
  for (const ranges of [spec.side, spec.posts, spec.screen, spec.cover ? [spec.cover] : []]) for (const [a, b] of ranges) marks.push(a, b);
  const zs = stations(
    marks,
    (z) => (z < 0.9 ? 0.07 : z < 2.2 ? 0.11 : 0.24),
    (z) => [half(z), waist(z) + rise(z), floor(z)],
    coarse
  );
  const within = (ranges, z) => ranges.some(([a, b]) => z > a && z < b);
  const rings = skin(out, zs, control, CUTS, (j, z) => {
    if (j < 2) return MAT.under;
    if (j === 2 && spec.clad) return MAT.trim;
    if (j === 7 || j === 8) {
      if (within(spec.side, z)) return MAT.glass;
      if (within(spec.posts, z)) return MAT.trim;
    }
    if (j >= 10 && within(spec.screen, z)) return MAT.glass;
    if (j >= 8 && spec.cover && within([spec.cover], z)) return MAT.trim;
    return MAT.paint;
  });
  cap(out, rings[0], -1, MAT.paint);
  cap(out, rings[rings.length - 1], 1, MAT.paint);

  /** The height of the skin along the centre line. */
  const crest = (z) => {
    const line = drawn(control(z), CUTS);
    return line[line.length - 1][1];
  };
  // The high stop lamp, lying on the glass or under the lip of the roof.
  const s = spec.stop;
  quad(out, [-0.14, crest(s - 0.02) + 0.006, s - 0.02], [-0.14, crest(s + 0.02) + 0.006, s + 0.02], [0.14, crest(s + 0.02) + 0.006, s + 0.02], [0.14, crest(s - 0.02) + 0.006, s - 0.02], MAT.stop);
  // The aerial, a fin at the back of the roof.
  if (spec.fin) fin(out, Math.min(crest(spec.fin), crest(spec.fin + 0.17)), spec.fin);
  // Roof rails.
  if (spec.rails)
    for (const side of [1, -1]) {
      const [x, z0, z1] = spec.rails;
      const y = Math.min(crest(z0 + 0.1), crest(z1 - 0.1)) - 0.012;
      box(out, side * x - 0.02, side * x + 0.02, y, y + 0.05, z0, z1, MAT.trim);
    }

  wheels(out, half(L / 2) + 0.004, spec.axles, spec.wheel, 0.23, spec.arch, sides);
  const m = spec.mirror;
  if (detail < 2) mirrors(out, half(m) - 0.09, half(m) + 0.14, waist(m) - 0.03, m);
  return out;
}

// A saloon of today: a high tail with a lip, a short boot, a long rear window.
const SEDAN = {
  length: FLEET.sedan.length,
  half: [[0, 0.68], [0.015, 0.745], [0.05, 0.815], [0.12, 0.868], [0.28, 0.9], [0.6, 0.91], [3.9, 0.91], [4.25, 0.87], [4.48, 0.78], [4.58, 0.68], [FLEET.sedan.length, 0.6]],
  floor: [[0, 0.46], [0.03, 0.38], [0.1, 0.31], [0.3, 0.23], [0.6, 0.2], [4.2, 0.2], [4.5, 0.27], [FLEET.sedan.length, 0.4]],
  // the bumper, the upright panel of the boot with its lip, the boot lid, the waist under the glass, the bonnet
  waist: [[0, 0.54], [0.018, 0.6], [0.03, 0.64], [0.042, 0.76], [0.058, 0.88], [0.075, 0.97], [0.092, 1.02], [0.115, 1.045], [0.2, 1.052], [0.7, 1.058], [1.5, 1.03], [3.0, 0.98], [3.62, 0.94], [4.0, 0.89], [4.35, 0.8], [4.55, 0.68], [FLEET.sedan.length, 0.56]],
  roof: [[0.7, 1.058], [0.72, 1.066], [1.6, 1.405], [1.75, 1.432], [2.3, 1.445], [2.8, 1.42], [2.92, 1.395], [3.6, 0.955], [3.62, 0.94]],
  crown: 0.6,
  screen: [[0.74, 1.58], [2.94, 3.56]],
  side: [[1.25, 2.36], [2.46, 3.25]],
  posts: [[2.36, 2.46]],
  stop: 1.5,
  fin: 1.72,
  axles: [0.95, FLEET.sedan.length - 0.92],
  wheel: 0.33,
  arch: 0.06,
  mirror: 3.22,
  marks: [
    { is: "trim", x: [0, 1.2], y: [-1, 0.44], z: 0.62, round: 0.02 }, // the valance under the bumper
    { is: "reflex", x: [0.5, 0.72], y: [0.385, 0.415], z: 0.3, round: 0.008 },
    { is: "tail", x: [0.4, 1.2], y: [0.83, 0.975], z: 0.36, round: 0.035 },
    { is: "turn", x: [0.46, 1.2], y: [0.83, 0.872], z: 0.36, round: 0.02 },
    { is: "marker", x: [0, 0.42], y: [0.893, 0.913], z: 0.3, round: 0.004 }, // a bar of light from lamp to lamp
    { is: "trim", x: [0, 0.3], y: [0.655, 0.823], z: 0.3, round: 0.02 }, // the recess of the plate
    { is: "plate", x: [0, PLATE_HALF], y: [0.672, 0.806], z: 0.3, round: 0.008 },
    { is: "chrome", x: [0, 0.036], y: [0.938, 1.006], z: 0.3, round: 0.034 }, // the badge
  ],
  lamps: [[0.64, 0.92, 0.03, "tail"], [0.66, 0.85, 0.03, "turn"], [0, 1.37, 1.5, "stop"]],
};

// A compact sport utility: tall, an upright tailgate, dark cladding low down, rails on the roof.
const HATCH = {
  length: FLEET.hatch.length,
  half: [[0, 0.7], [0.015, 0.77], [0.05, 0.84], [0.12, 0.89], [0.28, 0.92], [0.5, 0.925], [3.7, 0.925], [4.05, 0.89], [4.3, 0.8], [4.4, 0.69], [FLEET.hatch.length, 0.62]],
  floor: [[0, 0.5], [0.03, 0.42], [0.1, 0.34], [0.3, 0.27], [0.6, 0.25], [4.0, 0.25], [4.3, 0.31], [FLEET.hatch.length, 0.44]],
  waist: [[0, 0.6], [0.02, 0.67], [0.05, 0.72], [0.062, 0.76], [0.075, 0.86], [0.1, 0.99], [0.135, 1.08], [0.16, 1.12], [0.5, 1.12], [2.3, 1.06], [3.05, 1.03], [3.9, 0.95], [4.25, 0.85], [4.38, 0.74], [FLEET.hatch.length, 0.62]],
  roof: [[0.16, 1.12], [0.175, 1.145], [0.4, 1.53], [0.44, 1.585], [0.55, 1.612], [1.4, 1.635], [2.1, 1.612], [2.22, 1.588], [3.03, 1.045], [3.05, 1.03]],
  crown: 0.63,
  screen: [[0.19, 0.41], [2.25, 2.99]],
  side: [[0.55, 1.28], [1.36, 2.2], [2.28, 2.9]],
  posts: [[1.28, 1.36], [2.2, 2.28]],
  stop: 0.43,
  fin: 0.62,
  rails: [0.56, 0.62, 2.2],
  clad: true,
  axles: [0.8, FLEET.hatch.length - 0.88],
  wheel: 0.36,
  arch: 0.1,
  mirror: 2.82,
  marks: [
    { is: "trim", x: [0, 1.2], y: [-1, 0.6], z: 0.75, round: 0.03 }, // cladding round the bumper
    { is: "rim", x: [0, 0.48], y: [0.43, 0.52], z: 0.3, round: 0.02 }, // skid plate
    { is: "reflex", x: [0.6, 0.8], y: [0.535, 0.568], z: 0.3, round: 0.008 },
    { is: "tail", x: [0.5, 1.2], y: [0.95, 1.105], z: 0.42, round: 0.04 },
    { is: "turn", x: [0.58, 1.2], y: [0.95, 0.995], z: 0.42, round: 0.02 },
    { is: "trim", x: [0, 0.3], y: [0.945, 0.985], z: 0.3, round: 0.015 }, // the grip over the plate
    { is: "plate", x: [0, PLATE_HALF], y: [0.79, 0.924], z: 0.3, round: 0.008 },
    { is: "chrome", x: [0, 0.036], y: [1.015, 1.083], z: 0.3, round: 0.034 },
  ],
  lamps: [[0.7, 1.04, 0.09, "tail"], [0.72, 0.97, 0.08, "turn"], [0, 1.6, 0.43, "stop"]],
};

// A ute with two rows of seats: a tall cab, and behind it a tray under a cover, closed by an upright tailgate.
const UTE = {
  length: FLEET.ute.length,
  half: [[0, 0.76], [0.015, 0.83], [0.05, 0.89], [0.12, 0.92], [0.25, 0.93], [4.5, 0.93], [4.9, 0.9], [5.15, 0.82], [5.26, 0.72], [FLEET.ute.length, 0.64]],
  floor: [[0, 0.52], [0.04, 0.46], [0.12, 0.4], [0.3, 0.34], [0.6, 0.3], [4.8, 0.3], [5.1, 0.36], [FLEET.ute.length, 0.5]],
  // the step bumper, the tailgate, the rail of the tray, the waist of the cab, the bonnet
  waist: [[0, 0.58], [0.02, 0.64], [0.045, 0.68], [0.055, 0.76], [0.065, 1.0], [0.075, 1.2], [0.09, 1.275], [0.12, 1.295], [0.3, 1.3], [1.6, 1.3], [2.6, 1.27], [3.42, 1.23], [4.4, 1.14], [5.0, 1.04], [5.22, 0.9], [FLEET.ute.length, 0.72]],
  roof: [[1.6, 1.3], [1.615, 1.34], [1.7, 1.72], [1.78, 1.785], [2.3, 1.81], [2.75, 1.79], [2.86, 1.765], [3.4, 1.245], [3.42, 1.23]],
  crown: 0.66,
  screen: [[1.63, 1.7], [2.88, 3.38]],
  side: [[1.76, 2.2], [2.28, 2.84]],
  posts: [[2.2, 2.28]],
  cover: [0.13, 1.58],
  stop: 1.725,
  fin: 1.95,
  axles: [1.2, 4.42],
  wheel: 0.39,
  arch: 0.09,
  mirror: 2.95,
  marks: [
    { is: "trim", x: [0, 1.2], y: [-1, 0.685], z: 0.3, round: 0.02 }, // the step bumper
    { is: "reflex", x: [0.62, 0.84], y: [0.6, 0.635], z: 0.3, round: 0.008 },
    { is: "tail", x: [0.71, 1.2], y: [0.88, 1.25], z: 0.2, round: 0.04 },
    { is: "turn", x: [0.71, 1.2], y: [0.88, 0.98], z: 0.2, round: 0.03 },
    { is: "trim", x: [0, 0.13], y: [1.13, 1.18], z: 0.3, round: 0.02 }, // the handle of the tailgate
    { is: "plate", x: [0, PLATE_HALF], y: [0.74, 0.874], z: 0.3, round: 0.008 },
    { is: "chrome", x: [0, 0.036], y: [0.98, 1.048], z: 0.3, round: 0.034 },
  ],
  lamps: [[0.8, 1.12, 0.05, "tail"], [0.8, 0.93, 0.05, "turn"], [0, 1.78, 1.725, "stop"]],
};

/** A panel van: one tall body, glazed only in the rear doors and the cab. */
function van(detail = 0) {
  const out = [];
  const coarse = [1, 2, 4][detail];
  const sides = [24, 12, 8][detail];
  const L = FLEET.van.length;
  const half = curve([[0, 0.9], [0.02, 0.955], [0.07, 0.99], [0.16, 1.0], [4.3, 1.0], [4.9, 0.97], [5.25, 0.86], [L, 0.78]]);
  const top = curve([[0, 2.17], [0.03, 2.225], [0.1, 2.255], [0.2, 2.26], [3.4, 2.26], [4.0, 2.16], [4.5, 1.72], [5.0, 1.22], [5.3, 1.05], [L, 0.98]]);
  const floor = curve([[0, 0.46], [0.2, 0.36], [0.5, 0.3], [4.9, 0.3], [5.25, 0.36], [L, 0.44]]);
  const control = (z) => {
    const w = half(z);
    const t = top(z);
    const f = floor(z);
    const h = t - f;
    return [
      [0, f],
      [w - 0.25, f],
      [w - 0.07, f + 0.01],
      [w - 0.008, f + 0.1],
      [w, f + 0.4 * h],
      [w - 0.008, f + 0.72 * h],
      [w - 0.03, f + 0.9 * h],
      [w - 0.12, t - 0.025],
      [(w - 0.12) * 0.55, t + 0.006],
      [0, t + 0.014],
    ];
  };
  const zs = stations(
    [0, 0.02, 0.07, 0.16, 0.5, 3.4, 3.95, 4.02, 4.5, 4.6, 4.92, 5.0, 5.3, L],
    (z) => (z < 1 ? 0.12 : 0.25),
    (z) => [half(z), top(z), floor(z)],
    coarse
  );
  const cuts = detail ? [1, 1, 1, 1, 1, 1, 2, 2, 1] : [1, 1, 2, 2, 2, 2, 3, 3, 2];
  const rings = skin(out, zs, control, cuts, (j, z) => {
    if (j < 2) return MAT.under;
    if (j >= 6 && z > 4.02 && z < 4.92) return MAT.glass; // windscreen
    if (j === 5 && z > 3.95 && z < 4.6) return MAT.glass; // cab doors
    return MAT.paint;
  });
  cap(out, rings[0], -1, MAT.paint);
  cap(out, rings[rings.length - 1], 1, MAT.paint);

  const z = -0.006;
  rears(out, 0.07, 0.7, 1.36, 1.95, z, MAT.glass); // a window in each rear door
  rear(out, -0.012, 0.012, 0.5, 2.12, z, MAT.trim); // where the doors meet
  rears(out, 0.76, 0.87, 0.95, 1.3, z, MAT.tail);
  rears(out, 0.76, 0.87, 0.82, 0.95, z, MAT.turn);
  rear(out, -0.2, 0.2, 2.06, 2.1, z, MAT.stop);
  rear(out, -0.9, 0.9, 0.46, 0.6, z, MAT.trim); // bumper
  rears(out, 0.6, 0.84, 0.49, 0.56, z - 0.002, MAT.reflex);
  rear(out, -PLATE_HALF, PLATE_HALF, 0.64, 0.774, z, MAT.plate);
  rears(out, 0.34, 0.44, 0.9, 1.2, z, MAT.trim); // door handles
  wheels(out, 1.004, [0.95, L - 1.05], 0.35, 0.24, 0.08, sides);
  if (detail < 2) mirrors(out, 0.93, 1.2, 1.3, 4.25);
  return out;
}

/** A rigid truck: a box body on a chassis behind a cab. */
function truck(detail = 0) {
  const out = [];
  const sides = [24, 12, 8][detail];
  const L = FLEET.truck.length;
  const z = -0.006;
  box(out, -1.24, 1.24, 1.02, 3.55, 0, 6.3, MAT.panel);
  box(out, -0.5, 0.5, 0.62, 1.02, 0.1, 6.4, MAT.trim); // chassis
  box(out, -1.16, 1.16, 0.75, 2.72, 6.5, L, MAT.paint); // cab
  quad(out, [-1.0, 1.75, L + 0.004], [1.0, 1.75, L + 0.004], [1.0, 2.5, L + 0.004], [-1.0, 2.5, L + 0.004], MAT.glass);
  for (const side of [1, -1]) flank(out, side, 1.164, 7.0, 8.1, 1.75, 2.45, MAT.glass);
  // The rear doors: frame, the seam between them, two lock bars each.
  rear(out, -1.24, 1.24, 1.02, 1.1, z, MAT.chrome);
  rear(out, -1.24, 1.24, 3.47, 3.55, z, MAT.chrome);
  rears(out, 1.16, 1.24, 1.1, 3.47, z, MAT.chrome);
  rear(out, -0.01, 0.01, 1.1, 3.47, z, MAT.trim);
  for (const x of [0.3, 0.82]) rears(out, x, x + 0.03, 1.14, 3.43, z - 0.01, MAT.chrome);
  rears(out, 0.2, 0.95, 1.9, 1.94, z - 0.012, MAT.chrome);
  // Marker lamps at the top corners, the tail board and the under-run bar.
  rears(out, 1.08, 1.2, 3.4, 3.46, z - 0.004, MAT.marker);
  box(out, -1.2, 1.2, 0.72, 0.96, -0.02, 0.1, MAT.trim);
  rears(out, 0.84, 1.14, 0.76, 0.92, -0.026, MAT.tail);
  rears(out, 0.68, 0.84, 0.76, 0.92, -0.026, MAT.turn);
  rear(out, -PLATE_HALF, PLATE_HALF, 0.773, 0.907, -0.026, MAT.plate);
  box(out, -1.15, 1.15, 0.44, 0.56, 0.02, 0.12, MAT.chrome);
  rears(out, 0.72, 1.1, 0.46, 0.54, 0.014, MAT.reflex);
  rears(out, 0.72, 1.2, 0.2, 0.7, 0.5, MAT.trim); // mud flaps
  // Twin rear wheels, single fronts.
  wheels(out, 1.2, [1.55], 0.5, 0.56, 0, sides);
  wheels(out, 1.18, [L - 1.3], 0.5, 0.3, 0, sides);
  return out;
}

/** Where each lamp sits, for the glow drawn round it: x, y, z, and which lamp it is. */
export const REAR_LAMPS = {
  sedan: SEDAN.lamps,
  hatch: HATCH.lamps,
  ute: UTE.lamps,
  van: [[0.815, 1.125, 0, "tail"], [0.815, 0.885, 0, "turn"], [0, 2.08, 0, "stop"]],
  truck: [[0.99, 0.84, -0.02, "tail"], [0.76, 0.84, -0.02, "turn"], [1.14, 3.43, 0, "marker"]],
};
/** The number plate of each: from and to, in height. */
export const PLATE = { sedan: [0.672, 0.806], hatch: [0.79, 0.924], ute: [0.74, 0.874], van: [0.64, 0.774], truck: [0.773, 0.907] };

/**
 * What is painted on the skin of each car: boxes in the space of the model,
 * the same on both sides, each wherever it meets the bodywork. A lamp that
 * starts on the tail and runs round the corner is one box.
 * Eight floats each: the middle of the box (x, y, z), the rounding of its
 * corners, half its size (x, y, z), what it is.
 */
const boxes = (marks) => {
  const out = [];
  for (const m of marks) {
    const z0 = -1;
    // a mark that starts on the centre line runs across it
    const x0 = m.x[0] === 0 ? -m.x[1] : m.x[0];
    out.push((x0 + m.x[1]) / 2, (m.y[0] + m.y[1]) / 2, (z0 + m.z) / 2, m.round, (m.x[1] - x0) / 2, (m.y[1] - m.y[0]) / 2, (m.z - z0) / 2, MAT[m.is]);
  }
  return out;
};
export const MARKS = { sedan: boxes(SEDAN.marks), hatch: boxes(HATCH.marks), ute: boxes(UTE.marks) };
export const MOST_MARKS = 8;

/** How many versions of each vehicle there are: the full one, and two lighter ones for further off. */
const DETAILS = 3;

/** The meshes, built once: for each of sedan, hatch, ute, van and truck, a Float32Array of STRIDE floats per vertex at each level of detail. */
export function buildFleet() {
  const each = (make) => Array.from({ length: DETAILS }, (_, detail) => new Float32Array(make(detail)));
  return {
    sedan: each((d) => car(SEDAN, d)),
    hatch: each((d) => car(HATCH, d)),
    ute: each((d) => car(UTE, d)),
    van: each(van),
    truck: each(truck),
  };
}
