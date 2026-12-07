// The traffic of the tunnel demo: one simulation, read by the plan and by the
// camera view, so a vehicle is in the same place in both.
//
// Positions are in the units of the plan (scene.js): x along the tube, y
// across it; speeds are in units per second. Every vehicle follows the one in
// front the way a driver does (the intelligent driver model), changes lane
// only into a gap that is safe for the vehicle it would cut in front of, and
// comes round again once it has left the far end.

import { FLEET, LANE_X, MIMIC, UNIT } from "./scene";

const LANE_Y = MIMIC.laneY;
const M = 1 / UNIT; // plan units in a metre
const KMH = M / 3.6; // plan units per second in a km/h
const ACROSS = LANE_X / MIMIC.laneGap; // metres in a plan unit across the road

/** Vehicles enter before the plan begins and leave well past the north portal. */
export const ROAD = { from: -60, to: 2100 };

const OPEN_ROAD = 80; // km/h beyond the tunnel, where its signs no longer apply
const LAST_SIGN = MIMIC.gantries[MIMIC.gantries.length - 1];

const QUEUE = 2.2 * M; // bumper to bumper at a standstill
const HEADWAY = 0.75; // seconds kept behind the vehicle in front
const COMFORT = 2.6 * M; // the braking a driver finds comfortable, m/s²
const EASE = 2.2 * M; // slowing for a lower limit
const FIRM = 3.0 * M; // stopping at the start of a closed lane
const HARD = 8.0 * M; // the most any vehicle brakes
const YIELD = 2.0 * M; // how hard a driver slows to make room for another
const GIVE = 3.0 * M; // the most a driver brakes to let another in altogether
const STOP = 5.0 * M; // a vehicle in trouble, braking to a stop
const CLEAR = 6.5 * M; // room left behind a broken-down vehicle, enough to pull out again
const CLOSE = 0.6 * M; // how near a vehicle passes one it is steering round
const SWERVE = 1.6; // how briskly a lane is changed, 1/s
const THINK = 1.2; // seconds, on average, between two looks at the other lane
const WIDEST = 2.48; // metres: the widest vehicle on the road
const BESIDE = 0.25; // metres kept between two vehicles side by side
const SOON = 5; // seconds: a vehicle further from its resting place than this is not the first choice

const KIND = {
  sedan: { go: 1.9 * M, top: Infinity },
  hatch: { go: 1.9 * M, top: Infinity },
  ute: { go: 1.7 * M, top: Infinity },
  van: { go: 1.5 * M, top: 76 * KMH },
  truck: { go: 1.0 * M, top: 70 * KMH },
};
// Paint, as often as it is seen on the road: white, silver, graphite, black, blue, red.
const PAINTS = [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 5];

// Where everything starts: x, lane, kind, paint. The camera opens on five
// vehicles between the gantries, with a clear road in front of it.
const START = [
  [-45, 1, "truck", 4],
  [55, 2, "sedan", 2],
  [150, 1, "van", 0],
  [250, 2, "hatch", 4],
  [345, 1, "ute", 0],
  [440, 2, "sedan", 1],
  [531, 1, "sedan", 0],
  [599, 2, "hatch", 2],
  [668, 1, "hatch", 1],
  [761, 2, "ute", 2],
  [846, 1, "sedan", 4],
  [960, 2, "van", 0],
  [1065, 1, "sedan", 5],
  [1150, 2, "ute", 1],
  [1260, 1, "truck", 0],
  [1345, 2, "sedan", 2],
  [1450, 1, "hatch", 0],
  [1560, 2, "sedan", 3],
  [1650, 1, "ute", 0],
  [1765, 2, "sedan", 1],
  [1870, 1, "van", 0],
  [1980, 2, "hatch", 2],
];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
/** A vehicle uses the lane it is heading for and any lane it has not yet left clear for the widest vehicle. */
const uses = (c, lane) => c.lane === lane || Math.abs(c.y - LANE_Y[lane]) < c.reach;
/** Two vehicles that cannot pass each other where they are. */
const abreast = (a, b) => Math.abs(a.y - b.y) * ACROSS < (a.wide + b.wide) / 2 + BESIDE;
const inTheWay = (a, b) => (uses(a, 1) && uses(b, 1)) || (uses(a, 2) && uses(b, 2));
const settled = (c) => Math.abs(c.y - c.off - LANE_Y[c.lane]) < 3;
/** How sharply a vehicle can turn out of its lane, in metres across per metre along: on full lock at a crawl, gently at speed. */
const turn = (v) => clamp(0.85 - (0.65 * (v * UNIT - 2)) / 7, 0.2, 0.85);

/** The pull of an open road: towards the speed the driver wants, never braking harder for a limit than is comfortable. */
function free(c) {
  const r = c.v / c.want;
  const r2 = r * r;
  return Math.max(-EASE, c.go * (1 - r2 * r2 * r2 * r2));
}

/** The braking a gap asks for. `closing` is how fast the gap is shrinking, `keep` the room wanted at a standstill. */
function follow(c, gap, closing, keep) {
  const wanted = keep + Math.max(0, c.v * HEADWAY + (c.v * closing) / (2 * Math.sqrt(c.go * COMFORT)));
  const r = wanted / Math.max(gap, 0.2 * M);
  return -c.go * r * r;
}

/** A small repeatable generator, so the traffic can be replayed. */
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {{ still?: boolean, seed?: number }} options `still` holds every vehicle where it is
 * (reduced motion): signs and signals still answer, nothing drives.
 */
export function createTraffic({ still = false, seed = Math.floor(Math.random() * 2 ** 31) } = {}) {
  const rnd = random(seed);
  const cars = START.map(([x, lane, kind, paint], id) => {
    const pace = 0.97 + 0.03 * rnd();
    const off = (rnd() - 0.5) * 5;
    const want = Math.min(OPEN_ROAD * KMH * pace, KIND[kind].top);
    return {
      id,
      kind,
      paint,
      w: FLEET[kind].length * M, // length along the road
      wide: FLEET[kind].width, // metres
      reach: (FLEET[kind].width / 2 + WIDEST / 2 + BESIDE) / ACROSS, // how far from the middle of a lane it still takes room there
      x, // the tail
      y: LANE_Y[lane] + off,
      off, // where in its lane this driver keeps
      lane,
      v: still ? 0 : want,
      acc: 0,
      drift: 0,
      yaw: 0,
      brake: 0, // brake lamps, 0 to 1
      hazard: false,
      halt: null, // where a vehicle in trouble will come to rest
      grip: STOP,
      stopping: false,
      through: false,
      pace,
      swerve: SWERVE * (0.85 + 0.3 * rnd()),
      go: KIND[kind].go,
      top: KIND[kind].top,
      limit: OPEN_ROAD,
      want,
      since: 9, // seconds since it last changed lane
      gives: null, // the vehicle it is letting in
      patience: 0, // seconds it has stood waiting for that vehicle to move
    };
  });
  let held = null;
  let wasClosed = false;
  let shown = OPEN_ROAD;

  /** Still in the closed lane, with the tunnel ahead or around it. */
  const merging = (c, closed) => closed && c.lane === 2 && c !== held && c.x < MIMIC.portal.north;

  /** What the road would ask of `c` if it were in `lane`. */
  function pull(c, lane) {
    let hold = 0;
    for (const o of cars) {
      if (o === c || o.x <= c.x || !uses(o, lane)) continue;
      hold = Math.min(hold, follow(c, o.x - c.x - c.w, c.v - o.v, o.hazard ? CLEAR : QUEUE));
    }
    return free(c) + hold;
  }

  /** Enough clear road ahead in its own lane to steer out of it before reaching whatever is there. */
  function canLeave(c) {
    const need = ((c.reach * ACROSS) / turn(c.v)) * 1.15 * M;
    for (const o of cars) {
      if (o === c || o.x <= c.x || !uses(o, c.lane)) continue;
      // A vehicle that is moving away leaves the room by itself; one that stands has to be cleared outright.
      const share = o.hazard ? 1 : clamp(1 - o.v / Math.max(c.v, 0.5 * M), 0, 1);
      if (o.x - c.x - c.w < need * share + 0.4 * M) return false;
    }
    return true;
  }

  /** Room for `c` in `lane`: behind the vehicle it would follow, and without making the one behind brake harder than `safe`. */
  function room(c, lane, safe) {
    let lead = null;
    let back = null;
    for (const o of cars) {
      if (o === c || !uses(o, lane)) continue;
      if (o.x > c.x) {
        if (!lead || o.x < lead.x) lead = o;
      } else if (!abreast(o, c) && (!back || o.x > back.x)) back = o; // one already behind it in its path follows it anyway
    }
    if (lead) {
      const gap = lead.x - c.x - c.w;
      if (gap < 1.5 * M || follow(c, gap, c.v - lead.v, lead.hazard ? CLEAR : QUEUE) < -safe) return false;
    }
    if (back) {
      const gap = c.x - back.x - back.w;
      if (gap < 1.5 * M || follow(back, gap, back.v - c.v, QUEUE) < -safe) return false;
    }
    return true;
  }

  /** A vehicle that has left the far end joins the back of the traffic again, as another vehicle. */
  function again(c) {
    const rear = [null, null, null];
    for (const o of cars) {
      if (o === c) continue;
      for (const lane of [1, 2]) if (uses(o, lane) && (!rear[lane] || o.x < rear[lane].x)) rear[lane] = o;
    }
    // Into the lane with more room at the back; with lane 2 closed ahead, drivers arrive already in lane 1.
    const x1 = rear[1] ? rear[1].x : Infinity;
    const x2 = rear[2] ? rear[2].x : Infinity;
    const lane = wasClosed ? 1 : Math.abs(x1 - x2) < 40 ? (rnd() < 0.5 ? 1 : 2) : x1 > x2 ? 1 : 2;
    const last = rear[lane];
    c.pace = 0.97 + 0.03 * rnd();
    c.off = (rnd() - 0.5) * 5;
    c.limit = shown;
    c.want = Math.min(c.limit * KMH * c.pace, c.top);
    c.v = c.want;
    let x = ROAD.from - rnd() * 70;
    // Far enough behind the last vehicle to slow down for it in comfort.
    if (last) x = Math.min(x, last.x - c.w - QUEUE - c.v * HEADWAY * 1.3 - Math.max(0, c.v * c.v - last.v * last.v) / (2 * COMFORT) - rnd() * 60);
    Object.assign(c, { x, lane, y: LANE_Y[lane] + c.off, acc: 0, drift: 0, yaw: 0, brake: 0, through: false, since: 9, gives: null, patience: 0 });
    c.paint = PAINTS[Math.floor(rnd() * PAINTS.length)];
  }

  function advance(dt, limit, closed) {
    shown = limit;
    if (closed !== wasClosed) {
      wasClosed = closed;
      for (const c of cars) {
        // Too close to stop at the start of the closure: it carries on and leaves the lane further in.
        const d = MIMIC.closureX - c.x - c.w;
        c.through = closed && c.lane === 2 && (d <= 0 || (c.v * c.v) / (2 * d) > 4.5 * M);
      }
    }
    for (const c of cars) {
      // A driver obeys the signs still ahead; past the last gantry the limit is the one they passed, and outside it is the open road's.
      if (c.x + c.w < LAST_SIGN) c.limit = limit;
      else if (c.x > MIMIC.portal.north) c.limit = OPEN_ROAD;
      c.want = Math.min(c.limit * KMH * c.pace, c.top);
      c.since += dt;
    }

    // Lane changes: out of a closed lane as soon as there is room, otherwise only to get past something slower.
    for (const c of cars) {
      if (c === held) continue;
      if (closed) {
        if (merging(c, closed) && canLeave(c) && room(c, 1, 3.5 * M)) {
          c.lane = 1;
          c.since = 0;
        }
      } else if (c.since > 5 && settled(c) && rnd() < dt / THINK) {
        const other = 3 - c.lane;
        if (pull(c, other) - pull(c, c.lane) > 0.5 * M && canLeave(c) && room(c, other, 3 * M)) {
          c.lane = other;
          c.since = 0;
        }
      }
    }

    for (const c of cars) {
      const open = free(c);
      let hold = 0;
      for (const o of cars) {
        if (o === c || o.x <= c.x || !inTheWay(c, o)) continue;
        // A vehicle left behind in the old lane may be passed close; a broken-down one is given room.
        const keep = !uses(o, c.lane) ? CLOSE : o.hazard ? CLEAR : QUEUE;
        hold = Math.min(hold, follow(c, o.x - c.x - c.w, c.v - o.v, keep));
      }
      let a = open + hold;

      // Behind a broken-down vehicle a driver stops short, with the room to steer round it.
      if (held && c !== held && c.lane === 2 && held.x > c.x) {
        const d = held.halt - CLEAR - c.x - c.w;
        if (d > 0.01 * M) {
          const need = (c.v * c.v) / (2 * d);
          if (need >= COMFORT || d < c.v * 1.2) a = Math.min(a, -need);
        }
      }

      if (closed) {
        // Merging in turn. A driver in lane 1 lets in the nearest vehicle ahead that is ready to leave lane 2:
        // altogether when that takes no more than ordinary braking, and by easing off otherwise. A driver
        // leaving lane 2 eases off to slot in behind the nearest vehicle ahead in lane 1.
        const mine = merging(c, closed);
        let partner = null;
        if (c.gives && (c.lane !== 1 || c.gives.x < c.x + c.w || !merging(c.gives, closed) || !canLeave(c.gives))) c.gives = null;
        // Nobody waits for ever: after a few seconds at a standstill the offer is withdrawn for a while.
        if (c.patience < 0) c.patience = Math.min(0, c.patience + dt);
        else if (c.gives && c.v === 0) c.patience += dt;
        else c.patience = 0;
        if (c.patience > 4) {
          c.gives = null;
          c.patience = -6;
        }
        for (const o of cars) {
          if (o === c || o.x <= c.x + c.w * 0.5) continue;
          if ((mine ? uses(o, 1) : c.lane === 1 && merging(o, closed) && canLeave(o)) && (!partner || o.x < partner.x)) partner = o;
        }
        if (partner && !c.gives && c.patience >= 0) {
          const gap = partner.x - c.x - c.w;
          const asked = follow(c, gap, c.v - partner.v, QUEUE);
          if (!mine && gap > 1 * M && asked >= -GIVE) c.gives = partner;
          else if (c.v > 2 * M) a = Math.min(a, open + Math.max(asked, -YIELD)); // easing off is for vehicles on the move
        }
        if (c.gives) a = Math.min(a, open + follow(c, c.gives.x - c.x - c.w, c.v - c.gives.v, QUEUE));

        // The start of the closed lane, for those who have found no gap yet.
        if (c.lane === 2 && c !== held && !c.through) {
          const d = MIMIC.closureX - c.x - c.w - 0.5 * M;
          if (d <= 0.01 * M) {
            if (d > -1 * M) a = Math.min(a, -c.v / dt);
          } else {
            const need = (c.v * c.v) / (2 * d);
            if (need >= FIRM || d < c.v * 1.2) a = Math.min(a, -need);
          }
        }
      }

      // Its own trouble: an even braking that ends where it comes to rest.
      if (c.halt !== null) {
        const d = c.halt - c.x;
        if (d <= 0.01 * M || (c.stopping && c.v === 0)) {
          c.stopping = true;
          c.halt = c.x;
          a = Math.min(a, -c.v / dt);
        } else {
          const need = (c.v * c.v) / (2 * d);
          if (c.stopping || need >= c.grip || d < c.v) {
            c.stopping = true;
            a = Math.min(a, -need);
          }
        }
      }
      c.acc = clamp(a, -HARD, c.go);
    }

    for (const c of cars) {
      let v = c.v + c.acc * dt;
      if (v < 0.12 * M && c.acc <= 0) v = 0;
      c.v = Math.max(0, v);
      c.x += c.v * dt;

      // Across the road like a damped spring, and never more sharply than the vehicle can turn.
      const target = LANE_Y[c.lane] + c.off;
      const most = (c.v * UNIT * turn(c.v)) / ACROSS;
      c.drift = clamp(c.drift + (c.swerve * c.swerve * (target - c.y) - 2 * c.swerve * c.drift) * dt, -most, most);
      c.y += c.drift * dt;
      if (Math.abs(target - c.y) < 0.05 && Math.abs(c.drift) < 0.5) {
        c.y = target;
        c.drift = 0;
      }
      // It points where it is going; standing, it keeps the heading it stopped with.
      if (c.v > 0.3 * M) c.yaw += (Math.atan2(c.drift * ACROSS, c.v * UNIT) - c.yaw) * Math.min(1, dt * 9);

      // Brake lamps: while slowing, and while held in a queue. A broken-down vehicle at rest shows its hazards instead.
      const slowing = c.acc < (c.brake > 0.5 ? -0.4 : -0.9) * M || (c.v === 0 && c !== held);
      c.brake += ((slowing ? 1 : 0) - c.brake) * Math.min(1, dt * 14);

      if (c.x > ROAD.to) again(c);
    }
  }

  /**
   * One step of `dt` seconds.
   * @param {{ limit: number, closed: boolean }} state speed limit in km/h, and whether lane 2 is closed
   */
  function step(dt, { limit, closed }) {
    if (still) return;
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let i = 0; i < n; i += 1) advance(dt / n, limit, closed);
  }

  /**
   * A vehicle gets into trouble and stops in lane 2, in view of the camera: the one that can come to rest there soonest.
   * @returns {object | null} the vehicle, or null when none is on its way (ask again shortly)
   */
  function stopOne() {
    if (held) return held;
    const { from, to } = MIMIC.rest;
    let best = null;
    let wait = Infinity;
    let halt = 0;
    const offer = (c, at, time) => {
      if (time < wait) {
        best = c;
        halt = at;
        wait = time;
      }
    };
    if (still) {
      // Nothing moves: the vehicle already standing nearest the middle of the view.
      for (const c of cars) if (c.lane === 2) offer(c, c.x, Math.abs(c.x - (from + to) / 2));
    } else {
      for (const pass of [1, 2, 3]) {
        if (best) break;
        for (const c of cars) {
          if (!settled(c) || c.lane !== (pass === 3 ? 1 : 2)) continue;
          if (pass === 3 && !room(c, 2, 3 * M)) continue; // last resort: one from lane 1 that can move across
          const least = (c.v * c.v) / (2 * 0.8 * HARD);
          if (c.x + least > to) continue; // too far along to stop in view
          const at = clamp(c.x + (c.v * c.v) / (2 * STOP), Math.max(from, c.x + least), to);
          // It drives on until it has to brake, then brakes evenly: how long until it stands.
          const grip = clamp((c.v * c.v) / (2 * Math.max(at - c.x, 1)), 0.8 * STOP, 0.8 * HARD);
          const time = Math.max(0, at - c.x - (c.v * c.v) / (2 * grip)) / Math.max(c.v, 2 * M) + c.v / grip;
          if (pass === 1 && time > SOON) continue;
          if (pass === 3 && time < 3.5) continue; // it needs the time to cross to lane 2
          // Not one that is about to be held up by something slower in front of it.
          if (cars.some((o) => o !== c && o.x > c.x && uses(o, 2) && o.x < at + c.w + CLEAR && o.v < c.v - 3 * M)) continue;
          offer(c, at, time);
        }
      }
    }
    if (!best) return null;
    held = best;
    best.lane = 2;
    best.halt = halt;
    best.hazard = true;
    best.stopping = still;
    best.grip = clamp((best.v * best.v) / (2 * Math.max(halt - best.x, 1)), 0.8 * STOP, 0.8 * HARD);
    return best;
  }

  /** The stopped vehicle is cleared and drives on. */
  function release() {
    if (!held) return;
    held.halt = null;
    held.hazard = false;
    held.stopping = false;
    held.since = 0;
    held = null;
  }

  return { cars, step, stopOne, release };
}
