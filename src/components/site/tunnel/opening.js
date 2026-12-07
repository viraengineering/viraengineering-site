// How the traffic of the tunnel demo opens.
//
// It always starts from the same seed, so the page the server sends and the
// page the browser builds show every vehicle in the same place.

import { createTraffic } from "./traffic";

export const SEED = 7;

const tenth = (v) => Math.round(v * 10) / 10;

/** Every vehicle as the plan first draws it: where it is, how long it is, and its paint. */
export const OPENING = createTraffic({ seed: SEED, still: true }).cars.map((c) => ({
  id: c.id,
  kind: c.kind,
  paint: c.paint,
  w: tenth(c.w),
  x: tenth(c.x),
  y: tenth(c.y - c.off),
}));
