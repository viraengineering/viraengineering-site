#!/usr/bin/env node
// Renders the still picture behind the camera view of the tunnel demo.
//
// A small path tracer written for this one scene: a two-lane road tunnel seen
// from a camera under the vault, 18 m before a gantry with two lane signals
// and a speed sign, with the north portal and the evening beyond it at the far
// end. Light is carried properly (area lights, glossy wall panels, several
// bounces), so the picture needs no hand painting. The sign faces are left
// dark on purpose: the website draws them, the traffic and the incident live
// on top, from the same camera.
//
//   node scripts/render-tunnel.js --w=1920 --spp=160 --out=tunnel-camera.png
//
// No dependencies. Every measure of the scene and of the camera comes from
// src/components/site/tunnel/scene.js, which the live view reads too.

import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import zlib from "node:zlib";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { CAMERA, BORE, LIGHTS, GANTRY_Z, SIGNS, FANS, DOOR, EXIT_SIGN, LAMPS, LOOK } from "../src/components/site/tunnel/scene.js";

// ---------------------------------------------------------------- camera ---
const CAM_Y = CAMERA.y;
const F_PER_W = CAMERA.focal;
const HORIZON = CAMERA.horizon;

// ----------------------------------------------------------------- scene ---
const HALF = BORE.half;
const KERB_X = BORE.kerbX;
const KERB_H = BORE.kerbH;
const SPRING = BORE.spring;
const CROWN = BORE.crown;
const VR = (HALF * HALF + (CROWN - SPRING) ** 2) / (2 * (CROWN - SPRING));
const VCY = CROWN - VR;
const Z_PORTAL = BORE.portalZ;
const TRENCH_TOP = BORE.trenchTop;
const LUM = { x: LIGHTS.x, hw: LIGHTS.halfWidth, y0: LIGHTS.y, y1: LIGHTS.top, len: LIGHTS.length, pitch: LIGHTS.pitch, k0: LIGHTS.first, k1: LIGHTS.last };
const LE = LIGHTS.radiance;
const SHOWN = 2.5; // the most a light is worth in the picture itself; what is above only feeds the glare
const LUM_TINT = LIGHTS.tint;
const SIGN = { hw: SIGNS.half, y0: SIGNS.bottom, y1: SIGNS.top, depth: SIGNS.depth };
const FAN = { x: FANS.x, y: FANS.y, r: FANS.r, z0: FANS.z - FANS.length / 2, z1: FANS.z + FANS.length / 2 };
const EXIT = EXIT_SIGN;
const LAMP = { x: LAMPS.x, y: LAMPS.y, r: LAMPS.r, z0: LAMPS.z0, pitch: LAMPS.pitch, n: LAMPS.count, shown: LAMPS.shown, power: LAMPS.power };

const vaultY = (x) => VCY + Math.sqrt(VR * VR - x * x);
/** How bright one luminaire is next to the others. */
const lumGain = (k, row) => 0.9 + 0.2 * hash2(k + 91, row + 5);

// Boxes: x0, x1, y0, y1, z0, z1, material (0 sign housing, 1 steel, 2 exit sign, 3 lamp post)
const BOXES = [];
for (const zg of GANTRY_Z) {
  BOXES.push([-2.74, 2.74, 6.4, 6.56, zg + 0.05, zg + 0.21, 1]);
  for (const xc of SIGNS.x) BOXES.push([xc - SIGN.hw, xc + SIGN.hw, SIGN.y0, SIGN.y1, zg, zg + SIGN.depth, 0]);
  for (const x of [-2.3, 0, 2.3]) BOXES.push([x - 0.04, x + 0.04, 6.56, vaultY(x) + 0.05, zg + 0.09, zg + 0.17, 1]);
}
for (const s of [-1, 1]) for (const z of [FAN.z0 + 0.7, FAN.z1 - 0.8]) BOXES.push([s * FAN.x - 0.05, s * FAN.x + 0.05, FAN.y + 0.45, vaultY(FAN.x) + 0.05, z, z + 0.1, 1]);
BOXES.push([EXIT.x0, EXIT.x1, EXIT.y0, EXIT.y1, EXIT.z0, EXIT.z1, 2]);
if (process.env.TUNNEL_TESTBOX) {
  // x0,x1,height,z0,z1,material, repeated. Test bodies on the road (6 matt white, 7 red gloss,
  // 8 black gloss): the live vehicles were matched against them. Never in the shipped picture.
  const v = process.env.TUNNEL_TESTBOX.split(",").map(Number);
  for (let i = 0; i + 5 < v.length; i += 6) BOXES.push([v[i], v[i + 1], 0, v[i + 2], v[i + 3], v[i + 4], v[i + 5]]);
}
const NB_IN = BOXES.length; // what follows stands outside, past the portal
const LAMP_AT = [];
for (let k = 0; k < LAMP.n; k += 1) {
  const z = LAMP.z0 + k * LAMP.pitch;
  for (const s of [-1, 1]) {
    LAMP_AT.push([s * LAMP.x, LAMP.y, z]);
    BOXES.push([s > 0 ? 5.22 : -5.38, s > 0 ? 5.38 : -5.22, TRENCH_TOP, LAMP.y + 0.24, z - 0.08, z + 0.08, 3]);
    BOXES.push([s > 0 ? LAMP.x - 0.3 : -5.3, s > 0 ? 5.3 : -LAMP.x + 0.3, LAMP.y + 0.16, LAMP.y + 0.24, z - 0.06, z + 0.06, 3]);
  }
}
const NB = BOXES.length;
const BX = new Float64Array(NB * 7);
BOXES.forEach((b, i) => BX.set(b, i * 7));
const Z_OUT = LAMP.z0 - 2;

// Infinite prisms along the tunnel: x0, x1, y0, y1 (trunking over the lights, cable trays)
const PRISMS = [
  [-LUM.x - 0.15, -LUM.x + 0.15, LUM.y1, LUM.y1 + 0.1],
  [LUM.x - 0.15, LUM.x + 0.15, LUM.y1, LUM.y1 + 0.1],
  [-HALF, -HALF + 0.3, 4.46, 4.54],
  [HALF - 0.3, HALF, 4.46, 4.54],
];
// Pipes along the tunnel: x, y, r
const PIPES = [
  [-4.3, 5.02, 0.075],
  [4.3, 5.02, 0.075],
];

const ID = { NONE: 0, FLOOR: 1, KERB: 2, WALL: 3, VAULT: 4, LUM: 5, LUMSIDE: 6, STEEL: 7, BOX: 8, FAN: 9, FANEND: 10, TRENCH: 11, HEAD: 12, LAMP: 13 };
const EPS = 1e-4;
const AUX = 14; // per pixel: depth, albedo rgb, normal xyz, luminance squared, lights as shown rgb, lights in full rgb

// ------------------------------------------------------------- utilities ---
function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ----------------------------------------------------------- intersection ---
// The nearest hit so far: distance, what it is, its normal, and which box or luminaire.
let hT = 0, hId = 0, hNx = 0, hNy = 0, hNz = 0, hObj = 0, hK = 0;
let sT0 = 0, sT1 = 0, sNx = 0, sNy = 0;
const take = (t, id, nx, ny, nz) => {
  hT = t;
  hId = id;
  hNx = nx;
  hNy = ny;
  hNz = nz;
};

/** A ray against a rectangle that runs the whole length of the tunnel. */
function slab2(ox, oy, dx, dy, x0, x1, y0, y1) {
  let t0 = -Infinity, t1 = Infinity, nx = 0, ny = 0;
  if (dx > 1e-12 || dx < -1e-12) {
    const inv = 1 / dx;
    let a = (x0 - ox) * inv, b = (x1 - ox) * inv, n = -1;
    if (a > b) { const s = a; a = b; b = s; n = 1; }
    if (a > t0) { t0 = a; nx = n; ny = 0; }
    if (b < t1) t1 = b;
  } else if (ox < x0 || ox > x1) return false;
  if (dy > 1e-12 || dy < -1e-12) {
    const inv = 1 / dy;
    let a = (y0 - oy) * inv, b = (y1 - oy) * inv, n = -1;
    if (a > b) { const s = a; a = b; b = s; n = 1; }
    if (a > t0) { t0 = a; nx = 0; ny = n; }
    if (b < t1) t1 = b;
  } else if (oy < y0 || oy > y1) return false;
  if (t0 > t1 || t1 < EPS) return false;
  sT0 = t0;
  sT1 = t1;
  sNx = nx;
  sNy = ny;
  return true;
}

/** Nearest hit along the ray before tMax. Leaves it in hT, hId and the normal. */
function intersect(ox, oy, oz, dx, dy, dz, tMax) {
  hT = tMax;
  hId = ID.NONE;
  let t, x, y, z;

  // The shell: road, kerbs, walls and vault, then the open cutting past the portal.
  if (dy < -1e-9) {
    t = -oy / dy;
    if (t > EPS && t < hT) {
      x = ox + dx * t;
      if (x >= -KERB_X && x <= KERB_X) take(t, ID.FLOOR, 0, 1, 0);
    }
    t = (KERB_H - oy) / dy;
    if (t > EPS && t < hT) {
      x = Math.abs(ox + dx * t);
      if (x >= KERB_X && x <= HALF) take(t, ID.KERB, 0, 1, 0);
    }
  }
  if (dx > 1e-9 || dx < -1e-9) {
    const s = dx > 0 ? 1 : -1;
    t = (s * KERB_X - ox) / dx;
    if (t > EPS && t < hT) {
      y = oy + dy * t;
      if (y >= 0 && y <= KERB_H) take(t, ID.KERB, -s, 0, 0);
    }
    t = (s * HALF - ox) / dx;
    if (t > EPS && t < hT) {
      y = oy + dy * t;
      const out = oz + dz * t > Z_PORTAL;
      if (y >= KERB_H && y <= (out ? TRENCH_TOP : SPRING)) take(t, out ? ID.TRENCH : ID.WALL, -s, 0, 0);
    }
  }
  const a = dx * dx + dy * dy;
  if (a > 1e-12) {
    const b = ox * dx + (oy - VCY) * dy;
    const c = ox * ox + (oy - VCY) * (oy - VCY) - VR * VR;
    const disc = b * b - a * c;
    if (disc > 0) {
      t = (-b + Math.sqrt(disc)) / a;
      if (t > EPS && t < hT) {
        y = oy + dy * t;
        if (y >= SPRING && oz + dz * t <= Z_PORTAL) {
          x = ox + dx * t;
          take(t, ID.VAULT, -x / VR, -(y - VCY) / VR, 0);
        }
      }
    }
  }
  // Seen from outside, the hill around the portal.
  if (dz < -1e-9 && oz > Z_PORTAL) {
    t = (Z_PORTAL - oz) / dz;
    if (t > EPS && t < hT) {
      x = ox + dx * t;
      y = oy + dy * t;
      const inside = x >= -HALF && x <= HALF && y >= 0 && (y <= SPRING || x * x + (y - VCY) * (y - VCY) <= VR * VR);
      if (!inside) take(t, ID.HEAD, 0, 0, 1);
    }
  }

  // Trunking and cable trays.
  for (let i = 0; i < PRISMS.length; i += 1) {
    const p = PRISMS[i];
    if (slab2(ox, oy, dx, dy, p[0], p[1], p[2], p[3]) && sT0 > EPS && sT0 < hT && oz + dz * sT0 < Z_PORTAL - 0.4) take(sT0, ID.STEEL, sNx, sNy, 0);
  }
  // Luminaires: a bar that is only there for part of every pitch.
  for (let s = -1; s <= 1; s += 2) {
    if (!slab2(ox, oy, dx, dy, s * LUM.x - LUM.hw, s * LUM.x + LUM.hw, LUM.y0, LUM.y1)) continue;
    if (sT0 <= EPS || sT0 >= hT) continue;
    const zin = oz + dz * sT0;
    const k = Math.floor(zin / LUM.pitch);
    if (zin - k * LUM.pitch <= LUM.len) {
      if (k >= LUM.k0 && k <= LUM.k1) {
        take(sT0, sNy === -1 ? ID.LUM : ID.LUMSIDE, sNx, sNy, 0);
        hK = k;
      }
    } else if (dz > 1e-9) {
      const kk = k + 1;
      t = (kk * LUM.pitch - oz) / dz;
      if (t <= sT1 && t < hT && kk >= LUM.k0 && kk <= LUM.k1) {
        take(t, ID.LUMSIDE, 0, 0, -1);
        hK = kk;
      }
    } else if (dz < -1e-9) {
      t = (k * LUM.pitch + LUM.len - oz) / dz;
      if (t <= sT1 && t < hT && k >= LUM.k0 && k <= LUM.k1) {
        take(t, ID.LUMSIDE, 0, 0, 1);
        hK = k;
      }
    }
  }
  // Pipes.
  for (let i = 0; i < PIPES.length; i += 1) {
    if (a < 1e-12) continue;
    const p = PIPES[i];
    const px = ox - p[0], py = oy - p[1];
    const b = px * dx + py * dy;
    const c = px * px + py * py - p[2] * p[2];
    const disc = b * b - a * c;
    if (disc <= 0) continue;
    t = (-b - Math.sqrt(disc)) / a;
    if (t > EPS && t < hT && oz + dz * t < Z_PORTAL - 0.4) take(t, ID.STEEL, (px + dx * t) / p[2], (py + dy * t) / p[2], 0);
  }
  // Boxes: sign housings, the rail they hang from, brackets. The ones outside
  // are only looked at by rays that get that far.
  const reach = oz > Z_OUT || (dz > 1e-9 && (Z_OUT - oz) / dz < hT);
  const nBox = reach ? NB : NB_IN;
  for (let i = 0; i < nBox; i += 1) {
    const o = i * 7;
    let t0 = -Infinity, t1 = Infinity, axis = 0, sign = 0, lo, hi, n;
    if (dx > 1e-12 || dx < -1e-12) {
      const inv = 1 / dx;
      lo = (BX[o] - ox) * inv;
      hi = (BX[o + 1] - ox) * inv;
      n = -1;
      if (lo > hi) { const s = lo; lo = hi; hi = s; n = 1; }
      if (lo > t0) { t0 = lo; axis = 0; sign = n; }
      if (hi < t1) t1 = hi;
    } else if (ox < BX[o] || ox > BX[o + 1]) continue;
    if (dy > 1e-12 || dy < -1e-12) {
      const inv = 1 / dy;
      lo = (BX[o + 2] - oy) * inv;
      hi = (BX[o + 3] - oy) * inv;
      n = -1;
      if (lo > hi) { const s = lo; lo = hi; hi = s; n = 1; }
      if (lo > t0) { t0 = lo; axis = 1; sign = n; }
      if (hi < t1) t1 = hi;
    } else if (oy < BX[o + 2] || oy > BX[o + 3]) continue;
    if (dz > 1e-12 || dz < -1e-12) {
      const inv = 1 / dz;
      lo = (BX[o + 4] - oz) * inv;
      hi = (BX[o + 5] - oz) * inv;
      n = -1;
      if (lo > hi) { const s = lo; lo = hi; hi = s; n = 1; }
      if (lo > t0) { t0 = lo; axis = 2; sign = n; }
      if (hi < t1) t1 = hi;
    } else if (oz < BX[o + 4] || oz > BX[o + 5]) continue;
    if (t0 > t1 || t0 <= EPS || t0 >= hT) continue;
    take(t0, ID.BOX, axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0);
    hObj = i;
  }
  // Jet fans: two cylinders under the vault.
  for (let s = -1; s <= 1; s += 2) {
    const px = ox - s * FAN.x, py = oy - FAN.y;
    if (a > 1e-12) {
      const b = px * dx + py * dy;
      const c = px * px + py * py - FAN.r * FAN.r;
      const disc = b * b - a * c;
      if (disc > 0) {
        t = (-b - Math.sqrt(disc)) / a;
        if (t > EPS && t < hT) {
          z = oz + dz * t;
          if (z >= FAN.z0 && z <= FAN.z1) take(t, ID.FAN, (px + dx * t) / FAN.r, (py + dy * t) / FAN.r, 0);
        }
      }
    }
    if (dz > 1e-9 || dz < -1e-9) {
      t = ((dz > 0 ? FAN.z0 : FAN.z1) - oz) / dz;
      if (t > EPS && t < hT) {
        const qx = px + dx * t, qy = py + dy * t;
        if (qx * qx + qy * qy <= FAN.r * FAN.r) {
          take(t, ID.FANEND, 0, 0, dz > 0 ? -1 : 1);
          hObj = s;
        }
      }
    }
  }
  // Street lights outside.
  if (reach) {
    for (let i = 0; i < LAMP_AT.length; i += 1) {
      const c = LAMP_AT[i];
      const px = ox - c[0], py = oy - c[1], pz = oz - c[2];
      const b = px * dx + py * dy + pz * dz;
      const disc = b * b - (px * px + py * py + pz * pz - LAMP.r * LAMP.r);
      if (disc <= 0) continue;
      t = -b - Math.sqrt(disc);
      if (t > EPS && t < hT) take(t, ID.LAMP, (px + dx * t) / LAMP.r, (py + dy * t) / LAMP.r, (pz + dz * t) / LAMP.r);
    }
  }
  return hId !== ID.NONE;
}

// -------------------------------------------------------------- materials ---
// What the surface at the last hit is made of: colour, GGX roughness, mirror
// reflectance head-on, and any light of its own.
let mR = 0, mG = 0, mB = 0, mA = 0.5, mF0 = 0.04;
let eR = 0, eG = 0, eB = 0;
let mCamOnly = false; // glows the camera sees but that light nothing
const paint = (r, g, b, alpha, f0 = 0.04) => {
  mR = r;
  mG = g;
  mB = b;
  mA = alpha;
  mF0 = f0;
};
const glow = (r, g, b, camOnly) => {
  eR = r;
  eG = g;
  eB = b;
  mCamOnly = camOnly;
};

/** Light of the street lamps on a surface outside, worked out directly. */
function outside(px, py, pz, nx, ny) {
  let w = 0;
  const kc = Math.round((pz - LAMP.z0) / LAMP.pitch);
  for (let k = kc - 2; k <= kc + 2; k += 1) {
    if (k < 0 || k >= LAMP.n) continue;
    const vz = LAMP.z0 + k * LAMP.pitch - pz;
    const vy = LAMP.y - py;
    for (let s = -1; s <= 1; s += 2) {
      const vx = s * LAMP.x - px;
      const r2 = vx * vx + vy * vy + vz * vz;
      const c = (nx * vx + ny * vy) / Math.sqrt(r2);
      if (c > 0) w += c / r2;
    }
  }
  w /= Math.PI;
  glow(mR * w * LAMP.power[0], mG * w * LAMP.power[1], mB * w * LAMP.power[2], true);
}

function shade(px, py, pz) {
  glow(0, 0, 0, false);
  mF0 = 0.04;
  switch (hId) {
    case ID.FLOOR: {
      const n1 = vnoise(px * 0.9, pz * 0.33);
      const n2 = vnoise(px * 6.3, pz * 6.3);
      const n3 = vnoise(px * 27, pz * 27);
      let alb = 0.07 * (0.8 + 0.3 * n1 + 0.12 * (n2 - 0.5) + 0.1 * (n3 - 0.5));
      let alpha = 0.44;
      const ax = px < 0 ? -px : px;
      const lx = Math.abs(ax - 1.75);
      // Where the wheels run the surface is polished; between them it is darker.
      const track = sstep(0.36, 0.08, Math.abs(lx - 0.8)) * (0.7 + 0.6 * vnoise(pz * 0.21, px * 0.5 + 3));
      alb *= 1 - 0.12 * track;
      alpha -= 0.15 * track;
      alb *= 1 - 0.2 * sstep(0.32, 0.04, lx) * vnoise(pz * 0.45 + 9, px * 2);
      const dash = pz - Math.floor(pz / 12) * 12 < 3;
      if (Math.abs(ax - 3.62) < 0.075 || (ax < 0.06 && dash)) {
        // Road markings, worn in places.
        const worn = 0.55 + 0.45 * sstep(0.2, 0.55, vnoise(px * 9, pz * 2.2));
        alb += (0.5 * (0.75 + 0.25 * n2) - alb) * worn;
        alpha = 0.42;
      }
      paint(alb * 0.96, alb * 0.985, alb * 1.05, alpha);
      if (pz > Z_PORTAL) outside(px, py, pz, 0, 1);
      break;
    }
    case ID.KERB: {
      const alb = 0.27 * (0.8 + 0.3 * vnoise(px * 3 + py * 5, pz * 1.5));
      paint(alb, alb * 0.99, alb * 0.96, 0.7);
      if (pz > Z_PORTAL && hNy > 0.5) outside(px, py, pz, 0, 1);
      break;
    }
    case ID.WALL: {
      const side = px < 0 ? 0 : 1;
      if (side === 0 && pz > DOOR.z0 - 0.1 && pz < DOOR.z1 + 0.1 && py < DOOR.top + 0.1) {
        // The way out: a green door in a pale frame.
        if (pz > DOOR.z0 && pz < DOOR.z1 && py < DOOR.top) paint(0.03, 0.17, 0.085, 0.3);
        else paint(0.5, 0.5, 0.48, 0.4);
      } else if (py < 0.8) {
        const alb = 0.25 * (0.82 + 0.3 * vnoise(pz * 1.7, py * 6));
        paint(alb, alb * 0.99, alb * 0.96, 0.7);
      } else if (py > 4.0) {
        paint(0.045, 0.048, 0.055, 0.8);
      } else {
        const pi = Math.floor(pz / 2);
        const ph = hash2(pi * 2 + side, (py > 2.4 ? 1 : 0) + 7);
        const jz = pz - pi * 2;
        if (jz < 0.012 || jz > 1.988 || Math.abs(py - 2.4) < 0.012) {
          paint(0.07, 0.07, 0.07, 0.6);
        } else {
          // Road spray greys the lower metre; nothing is evenly clean.
          const grime = 0.72 + 0.28 * sstep(0.8, 2.0, py);
          const streak = 0.95 + 0.1 * vnoise(pz * 9, py * 0.6);
          const cloud = 0.93 + 0.14 * vnoise(pz * 0.6 + side * 17, py * 0.9);
          const alb = (0.58 + 0.07 * ph) * grime * streak * cloud;
          paint(alb * 1.02, alb * 1.0, alb * 0.95, 0.14 + 0.1 * ph);
          // Enamel panels are never quite flat.
          const w = 0.007;
          hNy += w * Math.sin(pz * 2.1 + py * 1.3 + ph * 6.28);
          hNz += w * Math.sin(pz * 1.3 - py * 2.7 + ph * 12.6);
          const il = 1 / Math.sqrt(hNx * hNx + hNy * hNy + hNz * hNz);
          hNx *= il;
          hNy *= il;
          hNz *= il;
        }
      }
      break;
    }
    case ID.VAULT: {
      // The lining: rings of segments, with their joints.
      const ang = Math.atan2(px, py - VCY);
      const ring = pz - Math.floor(pz / 1.5) * 1.5 < 0.025;
      const seam = Math.abs(ang * 3.2 - Math.round(ang * 3.2)) < 0.006;
      const n = vnoise(pz * 2.3, ang * 9);
      const stain = vnoise(pz * 0.35 + 5, ang * 2.2);
      let alb = 0.085 * (0.75 + 0.3 * n) * (0.8 + 0.4 * stain);
      if (ring || seam) alb *= 0.45;
      paint(alb * 0.98, alb, alb * 1.04, 0.85);
      break;
    }
    case ID.LUM: {
      const g = LE * lumGain(hK, px < 0 ? -1 : 1);
      paint(0, 0, 0, 1);
      glow(g * LUM_TINT[0], g * LUM_TINT[1], g * LUM_TINT[2], false);
      break;
    }
    case ID.LUMSIDE:
      paint(0.5, 0.5, 0.5, 0.6);
      glow(0.03 * LE * LUM_TINT[0], 0.03 * LE * LUM_TINT[1], 0.03 * LE * LUM_TINT[2], true);
      break;
    case ID.STEEL:
      paint(0.09, 0.095, 0.1, 0.46, 0.35);
      break;
    case ID.BOX: {
      const o = hObj * 7;
      const mat = BX[o + 6];
      if (mat === 0) {
        paint(0.03, 0.031, 0.034, 0.45);
        if (hNz < -0.5) {
          // The face: a satin frame around the matt window the LEDs sit behind.
          const u = Math.abs(px - (BX[o] + BX[o + 1]) / 2) / SIGN.hw;
          const v = Math.abs(py - (BX[o + 2] + BX[o + 3]) / 2) / SIGN.hw;
          const m = u > v ? u : v;
          if (m < 0.925) paint(0.011, 0.011, 0.013, 0.7);
          else if (m < 0.94) paint(0.004, 0.004, 0.004, 0.7);
          else paint(0.05, 0.052, 0.056, 0.4);
        }
      } else if (mat === 1) {
        paint(0.09, 0.095, 0.1, 0.46, 0.35);
      } else if (mat === 2) {
        paint(0.05, 0.05, 0.05, 0.5);
        if (hNz < -0.5) {
          // Way out sign: a door and an arrow towards it, white on green.
          const X = px - (EXIT.x0 + EXIT.x1) / 2;
          const Y = py - (EXIT.y0 + EXIT.y1) / 2;
          const hw = (EXIT.x1 - EXIT.x0) / 2;
          const hh = (EXIT.y1 - EXIT.y0) / 2;
          if (Math.abs(X) < hw - 0.018 && Math.abs(Y) < hh - 0.018) {
            const door = X > -0.25 && X < -0.13 && Math.abs(Y) < 0.15;
            const head = X > -0.07 && X < 0.05 && Math.abs(Y) < (0.09 * (X + 0.07)) / 0.12;
            const shaft = X >= 0.05 && X < 0.24 && Math.abs(Y) < 0.032;
            if (door || head || shaft) glow(2.0, 2.1, 1.9, true);
            else glow(0.012, 0.52, 0.2, true);
          }
        }
      } else if (mat === 6) {
        paint(0.8, 0.8, 0.8, 0.6);
      } else if (mat === 7) {
        paint(0.5, 0.04, 0.03, 0.06, 0.05);
      } else if (mat === 8) {
        paint(0.02, 0.02, 0.022, 0.04, 0.05);
      } else {
        paint(0.05, 0.052, 0.056, 0.5);
      }
      break;
    }
    case ID.FAN:
      paint(0.16, 0.165, 0.17, 0.42, 0.4);
      break;
    case ID.FANEND: {
      const qx = px - hObj * FAN.x;
      const qy = py - FAN.y;
      const r = Math.sqrt(qx * qx + qy * qy);
      if (r > FAN.r - 0.06) {
        paint(0.16, 0.165, 0.17, 0.42, 0.4);
      } else if (r < 0.13) {
        paint(0.07, 0.072, 0.075, 0.4, 0.3); // the hub
      } else {
        const k = 0.01 + 0.025 * sstep(0.15, FAN.r - 0.06, r);
        paint(k, k, k, 0.6);
      }
      break;
    }
    case ID.TRENCH: {
      const alb = 0.2 * (0.8 + 0.35 * vnoise(pz * 0.8, py * 2.4));
      paint(alb, alb * 0.99, alb * 0.97, 0.8);
      outside(px, py, pz, hNx, 0);
      break;
    }
    case ID.LAMP:
      paint(0, 0, 0, 1);
      glow(LAMP.shown[0], LAMP.shown[1], LAMP.shown[2], false);
      break;
    default:
      paint(0.2, 0.2, 0.2, 0.8);
  }
}

// Dusk over the far end of the road: the last warm light on the horizon under
// a blue sky, and a line of trees against it.
let skR = 0, skG = 0, skB = 0;
function sky(dx, dy, dz) {
  if (dy < 0) {
    skR = 0.004;
    skG = 0.006;
    skB = 0.01;
    return;
  }
  const e = Math.asin(dy) * 57.29578;
  if (dz > 0.2 && e < 0.7) {
    const az = Math.atan2(dx, dz) * 57.29578;
    const ridge = 0.2 + 0.22 * vnoise(az * 0.9 + 11.3, 3.7) + 0.1 * vnoise(az * 4.1, 9.1);
    if (e < ridge) {
      skR = 0.006;
      skG = 0.009;
      skB = 0.016;
      return;
    }
  }
  const blue = Math.exp(-e / 16);
  const bR = 0.008 + 0.06 * blue;
  const bG = 0.014 + 0.125 * blue;
  const bB = 0.04 + 0.3 * blue;
  const warm = Math.exp(-e / 0.75) * (dz > 0 ? dz ** 4 : 0);
  skR = bR + (0.74 - bR) * warm;
  skG = bG + (0.35 - bG) * warm;
  skB = bB + (0.11 - bB) * warm;
}

// ------------------------------------------------------------- integrator ---
const WINDOW = 5; // luminaires each side of a point that are sampled directly
const N_WINDOW = 2 * (2 * WINDOW + 1);
const LUM_AREA = LUM.len * LUM.hw * 2;
const MAX_DEPTH = 7;
const CLAMP = 30;

// How the surface throws light from wi towards wo: the gloss, the share left
// for the body colour, and the chance the sampler had of picking wi.
let bSpec = 0, bKd = 0, bPdf = 0;
function bsdf(nx, ny, nz, wox, woy, woz, wx, wy, wz, nv, nl, a2, pS) {
  let hx = wox + wx, hy = woy + wy, hz = woz + wz;
  const hl = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz);
  hx *= hl;
  hy *= hl;
  hz *= hl;
  const nh = nx * hx + ny * hy + nz * hz;
  const vh = wox * hx + woy * hy + woz * hz;
  if (vh <= 1e-6) return false;
  const fr = mF0 + (1 - mF0) * (1 - vh) ** 5;
  const dd = nh * nh * (a2 - 1) + 1;
  const D = a2 / (Math.PI * dd * dd);
  const g1l = (2 * nl) / (nl + Math.sqrt(a2 + (1 - a2) * nl * nl));
  const g1v = (2 * nv) / (nv + Math.sqrt(a2 + (1 - a2) * nv * nv));
  bSpec = (D * g1l * g1v * fr) / (4 * nl * nv);
  bKd = (1 - fr) / Math.PI;
  bPdf = (pS * D * nh) / (4 * vh) + ((1 - pS) * nl) / Math.PI;
  return true;
}

function renderRows({ W, H, spp, rows, seed }) {
  const f = F_PER_W * W;
  const cx = W / 2;
  const hy = HORIZON * H;
  let rs = (seed * 2654435761) >>> 0;
  const rnd = () => {
    rs = (rs + 0x6d2b79f5) | 0;
    let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = rows.length;
  const col = new Float32Array(n * W * 3);
  const aux = new Float32Array(n * W * AUX);
  const strata = Math.max(1, Math.floor(Math.sqrt(spp)));

  for (let r = 0; r < n; r += 1) {
    const j = rows[r];
    for (let i = 0; i < W; i += 1) {
      let sr = 0, sg = 0, sb = 0, sDepth = 0, aR = 0, aG = 0, aB = 0, nX = 0, nY = 0, nZ = 0, l2 = 0;
      let dbR = 0, dbG = 0, dbB = 0, dfR = 0, dfG = 0, dfB = 0;
      for (let s = 0; s < spp; s += 1) {
        const jx = s < strata * strata ? ((s % strata) + rnd()) / strata : rnd();
        const jy = s < strata * strata ? (Math.floor(s / strata) + rnd()) / strata : rnd();
        let dx = (i + jx - cx) / f;
        let dy = -(j + jy - hy) / f;
        let dz = 1;
        const il = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        dx *= il;
        dy *= il;
        dz *= il;
        let ox = 0, oy = CAM_Y, oz = 0;
        let tr = 1, tg = 1, tb = 1, lr = 0, lg = 0, lb = 0;
        let prevPdf = 0, prevK = 0, prevX = 0, prevY = 0, prevZ = 0;

        for (let depth = 0; depth < MAX_DEPTH; depth += 1) {
          if (!intersect(ox, oy, oz, dx, dy, dz, 1e9)) {
            sky(dx, dy, dz);
            if (depth === 0) {
              sDepth += 400;
              dbR += skR;
              dbG += skG;
              dbB += skB;
              dfR += skR;
              dfG += skG;
              dfB += skB;
            } else {
              lr += tr * skR;
              lg += tg * skG;
              lb += tb * skB;
            }
            break;
          }
          const t = hT;
          const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t;
          const gNx = hNx, gNy = hNy, gNz = hNz;
          const id = hId;
          const lumK = hK;
          shade(px, py, pz);
          let nx = hNx, ny = hNy, nz = hNz;
          if (depth === 0) {
            sDepth += t;
            aR += mR;
            aG += mG;
            aB += mB;
            nX += gNx;
            nY += gNy;
            nZ += gNz;
          }
          if (eR > 0 || eG > 0 || eB > 0) {
            if (depth === 0) {
              // What the camera sees of a light is kept apart: clipped for the
              // picture, so that its edges stay smooth, and in full for the glare.
              const m = Math.max(eR, eG, eB);
              const k = m > SHOWN ? SHOWN / m : 1;
              dbR += eR * k;
              dbG += eG * k;
              dbB += eB * k;
              dfR += eR;
              dfG += eG;
              dfB += eB;
            } else if (id === ID.LUM) {
              // Found by bouncing: weighed against the chance of having picked it directly.
              let pl = 0;
              if (Math.abs(lumK - prevK) <= WINDOW) {
                const ddx = px - prevX, ddy = py - prevY, ddz = pz - prevZ;
                const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
                const cosL = ddy / Math.sqrt(d2);
                if (cosL > 1e-6) pl = d2 / (N_WINDOW * LUM_AREA * cosL);
              }
              const w = (prevPdf * prevPdf) / (prevPdf * prevPdf + pl * pl);
              lr += tr * eR * w;
              lg += tg * eG * w;
              lb += tb * eB * w;
            }
            if (!mCamOnly) break;
          }

          const wox = -dx, woy = -dy, woz = -dz;
          let nv = nx * wox + ny * woy + nz * woz;
          if (nv <= 1e-4) {
            // A bumped normal can face away: fall back to the true one.
            nx = gNx;
            ny = gNy;
            nz = gNz;
            nv = nx * wox + ny * woy + nz * woz;
            if (nv <= 1e-4) break;
          }
          const a2 = mA * mA;
          const sx = px + gNx * 2e-4, sy = py + gNy * 2e-4, sz = pz + gNz * 2e-4;
          const kc = Math.floor(pz / LUM.pitch);
          // How often the next direction is taken off the gloss rather than the body.
          const fv = mF0 + (1 - mF0) * (1 - nv) ** 5;
          const lumA = 0.2126 * mR + 0.7152 * mG + 0.0722 * mB;
          let pS = fv / (fv + (1 - fv) * lumA + 1e-6);
          pS = pS < 0.15 ? 0.15 : pS > 0.9 ? 0.9 : pS;

          // Light from one luminaire near this point.
          {
            const row = rnd() < 0.5 ? -1 : 1;
            const k = kc - WINDOW + Math.floor(rnd() * (2 * WINDOW + 1));
            if (k >= LUM.k0 && k <= LUM.k1) {
              const qx = row * LUM.x + (rnd() * 2 - 1) * LUM.hw;
              const qy = LUM.y0;
              const qz = k * LUM.pitch + rnd() * LUM.len;
              let wx = qx - sx, wy = qy - sy, wz = qz - sz;
              const d2 = wx * wx + wy * wy + wz * wz;
              const d = Math.sqrt(d2);
              wx /= d;
              wy /= d;
              wz /= d;
              const nl = nx * wx + ny * wy + nz * wz;
              if (nl > 1e-5 && wy > 1e-5 && gNx * wx + gNy * wy + gNz * wz > 0 && !intersect(sx, sy, sz, wx, wy, wz, d - 2e-3)) {
                const pl = d2 / (N_WINDOW * LUM_AREA * wy);
                if (bsdf(nx, ny, nz, wox, woy, woz, wx, wy, wz, nv, nl, a2, pS)) {
                  const wgt = (pl * pl) / (pl * pl + bPdf * bPdf);
                  const sc = ((nl * wgt) / pl) * LE * lumGain(k, row);
                  lr += tr * (mR * bKd + bSpec) * sc * LUM_TINT[0];
                  lg += tg * (mG * bKd + bSpec) * sc * LUM_TINT[1];
                  lb += tb * (mB * bKd + bSpec) * sc * LUM_TINT[2];
                }
              }
            }
          }

          // Next direction, in a frame built around the normal.
          const sgn = nz >= 0 ? 1 : -1;
          const aa = -1 / (sgn + nz);
          const bb = nx * ny * aa;
          const t1x = 1 + sgn * nx * nx * aa, t1y = sgn * bb, t1z = -sgn * nx;
          const t2x = bb, t2y = sgn + ny * ny * aa, t2z = -ny;
          let wx, wy, wz;
          const u1 = rnd();
          const u2 = rnd();
          if (rnd() < pS) {
            const ct = Math.sqrt((1 - u1) / (1 + (a2 - 1) * u1));
            const st = Math.sqrt(Math.max(0, 1 - ct * ct));
            const ph = 2 * Math.PI * u2;
            const lxh = st * Math.cos(ph);
            const lyh = st * Math.sin(ph);
            const hx = t1x * lxh + t2x * lyh + nx * ct;
            const hyy = t1y * lxh + t2y * lyh + ny * ct;
            const hz = t1z * lxh + t2z * lyh + nz * ct;
            const vhh = wox * hx + woy * hyy + woz * hz;
            wx = 2 * vhh * hx - wox;
            wy = 2 * vhh * hyy - woy;
            wz = 2 * vhh * hz - woz;
          } else {
            const rr = Math.sqrt(u1);
            const ph = 2 * Math.PI * u2;
            const lxh = rr * Math.cos(ph);
            const lyh = rr * Math.sin(ph);
            const lzh = Math.sqrt(Math.max(0, 1 - u1));
            wx = t1x * lxh + t2x * lyh + nx * lzh;
            wy = t1y * lxh + t2y * lyh + ny * lzh;
            wz = t1z * lxh + t2z * lyh + nz * lzh;
          }
          const nl = nx * wx + ny * wy + nz * wz;
          if (nl <= 1e-5 || gNx * wx + gNy * wy + gNz * wz <= 0) break;
          if (!bsdf(nx, ny, nz, wox, woy, woz, wx, wy, wz, nv, nl, a2, pS)) break;
          if (!(bPdf > 1e-9)) break;
          const sc = nl / bPdf;
          tr *= (mR * bKd + bSpec) * sc;
          tg *= (mG * bKd + bSpec) * sc;
          tb *= (mB * bKd + bSpec) * sc;
          if (depth >= 2) {
            const q = Math.min(0.95, Math.max(tr, tg, tb));
            if (rnd() > q) break;
            tr /= q;
            tg /= q;
            tb /= q;
          }
          prevPdf = bPdf;
          prevK = kc;
          prevX = sx;
          prevY = sy;
          prevZ = sz;
          ox = sx;
          oy = sy;
          oz = sz;
          dx = wx;
          dy = wy;
          dz = wz;
        }
        // Tame the rare path that would leave a white speck.
        const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
        if (lum > CLAMP) {
          const k = CLAMP / lum;
          lr *= k;
          lg *= k;
          lb *= k;
        }
        sr += lr;
        sg += lg;
        sb += lb;
        const lc = Math.min(lum, CLAMP);
        l2 += lc * lc;
      }
      const o = (r * W + i) * 3;
      col[o] = sr / spp;
      col[o + 1] = sg / spp;
      col[o + 2] = sb / spp;
      aux.set([sDepth, aR, aG, aB, nX, nY, nZ, l2, dbR, dbG, dbB, dfR, dfG, dfB].map((v) => v / spp), (r * W + i) * AUX);
    }
    if (parentPort && r % 8 === 7) parentPort.postMessage({ progress: 8 });
  }
  return { col, aux };
}

// ------------------------------------------------------------------ post ---
function blur5(src, w, h, ch) {
  const k = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];
  const run = (from, across) => {
    const to = new Float32Array(from.length);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1)
        for (let c = 0; c < ch; c += 1) {
          let s = 0;
          for (let d = -2; d <= 2; d += 1) {
            const xx = across ? Math.min(w - 1, Math.max(0, x + d)) : x;
            const yy = across ? y : Math.min(h - 1, Math.max(0, y + d));
            s += from[(yy * w + xx) * ch + c] * k[d + 2];
          }
          to[(y * w + x) * ch + c] = s;
        }
    return to;
  };
  return run(run(src, true), false);
}
function half(src, w, h) {
  const w2 = Math.max(1, w >> 1);
  const h2 = Math.max(1, h >> 1);
  const out = new Float32Array(w2 * h2 * 3);
  for (let y = 0; y < h2; y += 1)
    for (let x = 0; x < w2; x += 1)
      for (let c = 0; c < 3; c += 1) {
        const x0 = Math.min(w - 1, x * 2);
        const x1 = Math.min(w - 1, x * 2 + 1);
        const y0 = Math.min(h - 1, y * 2);
        const y1 = Math.min(h - 1, y * 2 + 1);
        out[(y * w2 + x) * 3 + c] = 0.25 * (src[(y0 * w + x0) * 3 + c] + src[(y0 * w + x1) * 3 + c] + src[(y1 * w + x0) * 3 + c] + src[(y1 * w + x1) * 3 + c]);
      }
  return { data: out, w: w2, h: h2 };
}
function addUpsampled(dst, w, h, src, sw, sh, weight) {
  for (let y = 0; y < h; y += 1) {
    const fy = ((y + 0.5) * sh) / h - 0.5;
    const y0 = Math.max(0, Math.floor(fy));
    const y1 = Math.min(sh - 1, y0 + 1);
    const ty = Math.min(1, Math.max(0, fy - y0));
    for (let x = 0; x < w; x += 1) {
      const fx = ((x + 0.5) * sw) / w - 0.5;
      const x0 = Math.max(0, Math.floor(fx));
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = Math.min(1, Math.max(0, fx - x0));
      for (let c = 0; c < 3; c += 1) {
        const a = src[(y0 * sw + x0) * 3 + c] * (1 - tx) + src[(y0 * sw + x1) * 3 + c] * tx;
        const b = src[(y1 * sw + x0) * 3 + c] * (1 - tx) + src[(y1 * sw + x1) * 3 + c] * tx;
        dst[(y * w + x) * 3 + c] += (a * (1 - ty) + b * ty) * weight;
      }
    }
  }
}

/** Edge-aware smoothing of the light, guided by what the first hit was. */
function denoise(col, aux, W, H, spp, passes) {
  const N = W * H;
  let cur = new Float32Array(N * 3);
  let vr = new Float32Array(N);
  const zs = new Float32Array(N);
  const skip = new Uint8Array(N);
  for (let p = 0; p < N; p += 1) {
    const q = p * AUX;
    const ar = aux[q + 1];
    const ag = aux[q + 2];
    const ab = aux[q + 3];
    const nn = aux[q + 4] ** 2 + aux[q + 5] ** 2 + aux[q + 6] ** 2;
    const lum = 0.2126 * col[p * 3] + 0.7152 * col[p * 3 + 1] + 0.0722 * col[p * 3 + 2];
    zs[p] = aux[q];
    // Lights and sky hold no reflected light to smooth.
    if (nn < 0.5 || aux[q] > 300 || ar + ag + ab < 1e-4) {
      skip[p] = 1;
      cur[p * 3] = col[p * 3];
      cur[p * 3 + 1] = col[p * 3 + 1];
      cur[p * 3 + 2] = col[p * 3 + 2];
      continue;
    }
    // The colour of the surface is taken out first, so that its texture is not smoothed away.
    cur[p * 3] = col[p * 3] / Math.max(0.01, ar);
    cur[p * 3 + 1] = col[p * 3 + 1] / Math.max(0.01, ag);
    cur[p * 3 + 2] = col[p * 3 + 2] / Math.max(0.01, ab);
    const al = 0.2126 * ar + 0.7152 * ag + 0.0722 * ab;
    vr[p] = Math.max(0, aux[q + 7] - lum * lum) / spp / Math.max(1e-4, al * al);
  }
  const kern = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16];
  for (let it = 0; it < passes; it += 1) {
    const step = 1 << it;
    const nxt = new Float32Array(N * 3);
    const nvr = new Float32Array(N);
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const p = y * W + x;
        if (skip[p]) {
          nxt[p * 3] = cur[p * 3];
          nxt[p * 3 + 1] = cur[p * 3 + 1];
          nxt[p * 3 + 2] = cur[p * 3 + 2];
          continue;
        }
        const q = p * AUX;
        const nx = aux[q + 4];
        const ny = aux[q + 5];
        const nz = aux[q + 6];
        const z = zs[p];
        const lp = 0.2126 * cur[p * 3] + 0.7152 * cur[p * 3 + 1] + 0.0722 * cur[p * 3 + 2];
        // variance, lightly blurred so single pixels do not decide
        let vs = 0;
        let vw = 0;
        for (let dy = -1; dy <= 1; dy += 1)
          for (let dx = -1; dx <= 1; dx += 1) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const w = (dx === 0 ? 2 : 1) * (dy === 0 ? 2 : 1);
            vs += vr[yy * W + xx] * w;
            vw += w;
          }
        const sigL = 4 * Math.sqrt(Math.max(0, vs / vw)) + 1e-4;
        const zx = Math.abs((x + 1 < W ? zs[p + 1] : z) - (x > 0 ? zs[p - 1] : z)) * 0.5;
        const zy = Math.abs((y + 1 < H ? zs[p + W] : z) - (y > 0 ? zs[p - W] : z)) * 0.5;
        let sr = 0, sg = 0, sb = 0, sv = 0, sw = 0;
        for (let dy = -2; dy <= 2; dy += 1)
          for (let dx = -2; dx <= 2; dx += 1) {
            const xx = x + dx * step;
            const yy = y + dy * step;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const pp = yy * W + xx;
            if (skip[pp]) continue;
            const qq = pp * AUX;
            const dn = nx * aux[qq + 4] + ny * aux[qq + 5] + nz * aux[qq + 6];
            if (dn <= 0) continue;
            const wn = dn ** 48;
            const wz = Math.exp(-Math.abs(zs[pp] - z) / (1.2 * (zx * Math.abs(dx) + zy * Math.abs(dy)) * step + 0.02 + z * 0.002));
            const lq = 0.2126 * cur[pp * 3] + 0.7152 * cur[pp * 3 + 1] + 0.0722 * cur[pp * 3 + 2];
            const wl = Math.exp(-Math.abs(lq - lp) / sigL);
            const w = kern[dx + 2] * kern[dy + 2] * wn * wz * wl;
            sr += cur[pp * 3] * w;
            sg += cur[pp * 3 + 1] * w;
            sb += cur[pp * 3 + 2] * w;
            sv += vr[pp] * w * w;
            sw += w;
          }
        if (sw > 1e-8) {
          nxt[p * 3] = sr / sw;
          nxt[p * 3 + 1] = sg / sw;
          nxt[p * 3 + 2] = sb / sw;
          nvr[p] = sv / (sw * sw);
        } else {
          nxt[p * 3] = cur[p * 3];
          nxt[p * 3 + 1] = cur[p * 3 + 1];
          nxt[p * 3 + 2] = cur[p * 3 + 2];
          nvr[p] = vr[p];
        }
      }
    cur = nxt;
    vr = nvr;
  }
  const out = new Float32Array(N * 3);
  for (let p = 0; p < N; p += 1) {
    if (skip[p]) {
      out[p * 3] = cur[p * 3];
      out[p * 3 + 1] = cur[p * 3 + 1];
      out[p * 3 + 2] = cur[p * 3 + 2];
      continue;
    }
    const q = p * AUX;
    out[p * 3] = cur[p * 3] * Math.max(0.01, aux[q + 1]);
    out[p * 3 + 1] = cur[p * 3 + 1] * Math.max(0.01, aux[q + 2]);
    out[p * 3 + 2] = cur[p * 3 + 2] * Math.max(0.01, aux[q + 3]);
  }
  return out;
}

/** From light to picture: haze, glare, exposure, the film curve and the grade. */
function finish(col, aux, W, H, o) {
  const N = W * H;
  const img = new Float32Array(N * 3);
  const glare = new Float32Array(N * 3);
  const f = F_PER_W * W;
  // Haze hangs in the tunnel, not outside: far things fade towards the colour
  // of the lit air for as long as the line of sight stays under the vault.
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const p = y * W + x;
      const q = p * AUX;
      const ux = (x + 0.5 - W / 2) / f;
      const uy = (y + 0.5 - HORIZON * H) / f;
      const inTunnel = Z_PORTAL * Math.sqrt(1 + ux * ux + uy * uy);
      const T = Math.exp(-o.fog * Math.min(aux[q], inTunnel));
      for (let c = 0; c < 3; c += 1) {
        img[p * 3 + c] = (col[p * 3 + c] + aux[q + 8 + c]) * T + o.fogColor[c] * (1 - T);
        glare[p * 3 + c] = img[p * 3 + c] + (aux[q + 11 + c] - aux[q + 8 + c]) * T;
      }
    }
  // Glare: bright lights spill a little, as through a lens. The widths are
  // those of a 1920 picture, whatever the size being rendered.
  if (o.bloom > 0) {
    const sum = new Float32Array(N * 3);
    let lvl = { data: glare, w: W, h: H };
    const full = [0.3, 0.26, 0.2, 0.14, 0.1];
    const shift = Math.max(0, Math.round(Math.log2(1920 / W)));
    const weights = full.slice(shift);
    for (let i = 0; i < shift && i < full.length; i += 1) weights[0] = (weights[0] ?? 0) + full[i];
    for (let i = 0; i < weights.length; i += 1) {
      lvl = half(lvl.data, lvl.w, lvl.h);
      const b = blur5(blur5(lvl.data, lvl.w, lvl.h, 3), lvl.w, lvl.h, 3);
      addUpsampled(sum, W, H, b, lvl.w, lvl.h, weights[i]);
      lvl = { data: b, w: lvl.w, h: lvl.h };
    }
    for (let p = 0; p < N * 3; p += 1) img[p] = img[p] * (1 - o.bloom) + sum[p] * o.bloom;
  }
  const out = Buffer.alloc(N * 3);
  let gs = 12345;
  const grnd = () => {
    gs = (gs + 0x6d2b79f5) | 0;
    let t = Math.imul(gs ^ (gs >>> 15), 1 | gs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const tone = (x) => {
    const v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    return v < 0 ? 0 : v > 1 ? 1 : v;
  };
  const oetf = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const p = y * W + x;
      let r = img[p * 3] * o.exposure;
      let g = img[p * 3 + 1] * o.exposure;
      let b = img[p * 3 + 2] * o.exposure;
      // Vignette
      const vx = (x / W - 0.5) * 2;
      const vy = (y / H - 0.5) * 2 * (H / W);
      const vg = 1 - o.vignette * (vx * vx + vy * vy);
      r = tone(r * vg);
      g = tone(g * vg);
      b = tone(b * vg);
      // Grade: a touch less colour, shadows towards the navy of the site, highlights a little warm.
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * o.saturation;
      g = l + (g - l) * o.saturation;
      b = l + (b - l) * o.saturation;
      const sh = (1 - l) ** 3;
      r += o.shadow[0] * sh;
      g += o.shadow[1] * sh;
      b += o.shadow[2] * sh;
      const hi = l * l * o.warm;
      r = Math.min(1, Math.max(0, r * (1 + hi)));
      g = Math.min(1, Math.max(0, g));
      b = Math.min(1, Math.max(0, b * (1 - hi)));
      // a gentle S curve
      r += o.contrast * (r * r * (3 - 2 * r) - r);
      g += o.contrast * (g * g * (3 - 2 * g) - g);
      b += o.contrast * (b * b * (3 - 2 * b) - b);
      r = oetf(Math.max(0, r));
      g = oetf(Math.max(0, g));
      b = oetf(Math.max(0, b));
      const gr = (grnd() + grnd() - 1) * o.grain;
      out[p * 3] = Math.max(0, Math.min(255, Math.round((r + gr) * 255)));
      out[p * 3 + 1] = Math.max(0, Math.min(255, Math.round((g + gr) * 255)));
      out[p * 3 + 2] = Math.max(0, Math.min(255, Math.round((b + gr) * 255)));
    }
  return out;
}

function writePNG(path, w, h, rgb) {
  const stride = w * 3 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y += 1) rgb.copy(raw, y * stride + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]));
}

// ------------------------------------------------------------------ main ---
if (!isMainThread) {
  const res = renderRows(workerData);
  parentPort.postMessage({ done: true, rows: workerData.rows, col: res.col, aux: res.aux }, [res.col.buffer, res.aux.buffer]);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const [k, v] = a.replace(/^--/, "").split("=");
      return [k, v ?? "1"];
    })
  );
  const W = +(args.w ?? 960);
  const H = +(args.h ?? Math.round(W / CAMERA.aspect));
  const spp = +(args.spp ?? 32);
  const threads = +(args.threads ?? Math.max(1, os.cpus().length));
  const out = args.out ?? "tunnel-camera.png";
  const raw = args.raw ?? out.replace(/\.png$/, ".f32"); // the light before development: --post develops it again
  const look = { ...LOOK };
  for (const k of ["fog", "bloom", "exposure", "vignette", "saturation", "grain", "warm", "contrast"]) if (args[k] !== undefined) look[k] = +args[k];
  const passes = +(args.denoise ?? 4);

  const run = async () => {
    let col;
    let aux;
    if (args.post) {
      const buf = fs.readFileSync(raw);
      const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
      col = f.slice(0, W * H * 3);
      aux = f.slice(W * H * 3);
    } else {
      col = new Float32Array(W * H * 3);
      aux = new Float32Array(W * H * AUX);
      const t0 = Date.now();
      let doneRows = 0;
      await Promise.all(
        Array.from({ length: threads }, (_, i) => {
          const rows = [];
          for (let j = i; j < H; j += threads) rows.push(j);
          return new Promise((resolve, reject) => {
            const w = new Worker(new URL(import.meta.url), { workerData: { W, H, spp, rows, seed: +(args.seed ?? 7) * 131 + i } });
            w.on("message", (m) => {
              if (m.progress) {
                doneRows += m.progress;
                if (doneRows % 64 < 8) process.stderr.write(`\r${((doneRows / H) * 100).toFixed(0)}%  ${((Date.now() - t0) / 1000).toFixed(0)}s `);
                return;
              }
              m.rows.forEach((j, r) => {
                col.set(m.col.subarray(r * W * 3, (r + 1) * W * 3), j * W * 3);
                aux.set(m.aux.subarray(r * W * AUX, (r + 1) * W * AUX), j * W * AUX);
              });
              resolve();
            });
            w.on("error", reject);
          });
        })
      );
      process.stderr.write(`\rtraced ${W}x${H} at ${spp} spp in ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
      const all = new Float32Array(col.length + aux.length);
      all.set(col, 0);
      all.set(aux, col.length);
      fs.writeFileSync(raw, Buffer.from(all.buffer));
    }
    const clean = passes > 0 ? denoise(col, aux, W, H, spp, passes) : col;
    writePNG(out, W, H, finish(clean, aux, W, H, look));
    process.stderr.write(`wrote ${out}\n`);
  };
  run();
}
