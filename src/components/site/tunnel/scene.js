// One tunnel, described once.
//
// The offline renderer (scripts/render-tunnel.js) builds the still picture of
// the bore from these numbers, and the live camera view draws the signs and
// the traffic over that picture from the same camera. Change a number here and
// the picture has to be rendered again.

/** Metres per unit of the schematic, chosen so that its traffic moves at true speed. */
export const UNIT = 1 / (3.6 * 1.45);

/** The schematic: positions along the bore, in its own units. */
export const MIMIC = {
  length: 1000,
  portal: { south: 70, north: 930 },
  gantries: [250, 500, 750],
  fans: [375, 625],
  laneY: { 1: 122, 2: 178 },
  laneGap: 28, // schematic units from the centre line to the middle of a lane
  closureX: 480,
  rest: { from: 588, to: 672 }, // where a vehicle in trouble comes to a stop: between gantries 2 and 3
};

/** The vehicles, in metres. The plan draws them to length; the camera view builds them whole. */
export const FLEET = {
  sedan: { length: 4.62, width: 1.82, height: 1.44 },
  hatch: { length: 4.42, width: 1.85, height: 1.63 },
  ute: { length: 5.3, width: 1.86, height: 1.81 },
  van: { length: 5.4, width: 2.0, height: 2.26 },
  truck: { length: 8.6, width: 2.48, height: 3.55 },
};

/** The camera hangs 18 m before gantry 2 and looks along the traffic. */
export const CAM_X = MIMIC.gantries[1] - 18 / UNIT;
export const CAMERA = {
  y: 4.4, // above the road
  focal: 2198 / 1600, // in picture widths: a 40 degree lens
  horizon: 0.46, // how far down the picture the horizon sits (a shifted lens, no tilt)
  aspect: 20 / 9,
};

export const LANE_X = 1.75; // middle of a lane, in metres from the centre line
/** Schematic x to metres ahead of the camera. */
export const ahead = (x) => (x - CAM_X) * UNIT;
/** Schematic y to metres left (negative) or right of the centre line. */
export const across = (y) => ((y - (MIMIC.laneY[1] + MIMIC.laneY[2]) / 2) / MIMIC.laneGap) * LANE_X;

export const BORE = {
  half: 5.0, // wall to centre line
  kerbX: 4.3,
  kerbH: 0.28,
  spring: 4.4, // where the wall panels end and the vault starts
  crown: 7.2,
  portalZ: ahead(MIMIC.portal.north),
  trenchTop: 3.4, // the walls of the open cutting beyond the portal
};

/** Two rows of luminaires: bars of light `length` long, one every `pitch`. */
export const LIGHTS = {
  x: 2.9,
  halfWidth: 0.11,
  y: 5.8,
  top: 5.88,
  length: 1.4,
  pitch: 4.0,
  first: -10,
  last: 24,
  radiance: 85,
  tint: [1.0, 0.95, 0.87],
};

/** Gantries ahead of the camera, with a lane signal over each lane and the speed sign between them. */
export const GANTRY_Z = MIMIC.gantries.map(ahead).filter((z) => z > 1);
export const SIGNS = {
  x: [-LANE_X, 0, LANE_X],
  half: 0.56, // housing
  face: 0.5, // LED window
  bottom: 5.28,
  top: 6.4,
  depth: 0.26,
};

export const FANS = { x: 2.1, y: 5.85, r: 0.55, z: ahead(MIMIC.fans[1]), length: 4.6 };
export const DOOR = { z0: 30.0, z1: 31.2, top: 2.5 };
export const EXIT_SIGN = { x0: -5.0, x1: -4.38, y0: 2.95, y1: 3.37, z0: 30.5, z1: 30.58 };
/** Street lights along the road beyond the portal. */
export const LAMPS = { x: 4.0, y: 6.6, r: 0.2, z0: 150, pitch: 32, count: 7, shown: [26, 15.5, 5.6], power: [110, 62, 20] };

/** How the picture is developed. The live view repeats it so that its colours sit in the picture. */
export const LOOK = {
  fog: 0.0042,
  fogColor: [0.07, 0.078, 0.09],
  bloom: 0.1,
  exposure: 1.4,
  vignette: 0.16,
  saturation: 0.92,
  shadow: [0.0, 0.004, 0.012],
  warm: 0.035,
  contrast: 0.35,
  grain: 0.012,
};

/** Where a point ahead of the camera lands in a picture w wide and h high. */
export function project(X, Y, Z, w, h) {
  const f = CAMERA.focal * w;
  return [w / 2 + (f * X) / Z, CAMERA.horizon * h - (f * (Y - CAMERA.y)) / Z];
}
