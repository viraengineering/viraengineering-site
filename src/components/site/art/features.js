import { arrow, balloon, circle, compose, greek, n, padlock, path, record, rect, tick } from "./kit";

// The nine modules of Aplant, one drawing each, named `feature-<slug>` (content/features.js). Each is
// keyed by balloons to the rows of "What it does": balloon n illustrates row n. One ink and one amber,
// the amber being the one thing the module acts on. No words are drawn: lines stand for them. Each sits
// centred by its ink in its `viewBox` (scripts/ink.cjs).

/** A jet fan in plan: its casing and the way it pushes the air. */
const fan = (x, y, cls = "o") => rect(`${cls} w`, x - 8, y - 3.5, 16, 7) + path(cls === "a" ? "a" : "t", `M${x - 4} ${y}h8m-2.5-2.5 2.5 2.5-2.5 2.5`);

/** A damper: its frame, its blade across it and the pivot. */
const damper = (x, y, w = 18, h = 14) =>
  rect("o w", x, y, w, h) + path("t", `M${x + 2} ${y + h - 2}L${x + w - 2} ${y + 2}`) + circle("of", x + w / 2, y + h / 2, 1.2);

/** A signal or sign seen from above, a square of `s` units centred on (x, y). */
const signal = (x, y, s = 7) => rect("o w", x - s / 2, y - s / 2, s, s);

/** A speech bubble, its top left at (x, y). */
const bubble = (x, y, w = 10, h = 7) => rect("o", x, y, w, h) + path("o", `M${x + 2.5} ${y + h}v3l3-3`);

/** A person, head and shoulders, the head centred on (x, y); `s` scales it. */
const person = (x, y, s = 1) =>
  circle("o", x, y, 5.5 * s) + path("o", `M${n(x - 12 * s)} ${n(y + 21 * s)}a${n(12 * s)} ${n(10 * s)} 0 0 1 ${n(24 * s)} 0`);

/** A clock face with its hands at three o'clock: a period. */
const clock = (x, y, r = 10) => circle("o w", x, y, r) + path("o", `M${x} ${n(y - r * 0.6)}V${y}H${n(x + r * 0.5)}`);

/** A store: a cylinder `w` wide and `h` tall, its top left at (x, y). */
function cylinder(x, y, w, h) {
  const rx = w / 2;
  const ry = n(w * 0.16);
  const top = y + ry;
  const foot = y + h - ry;
  return (
    path("o w", `M${x} ${top}V${foot}A${rx} ${ry} 0 0 0 ${x + w} ${foot}V${top}A${rx} ${ry} 0 0 0 ${x} ${top}Z`) +
    path("o", `M${x} ${top}A${rx} ${ry} 0 0 0 ${x + w} ${top}`)
  );
}

/** A polyline through points given from an origin (ox, oy). */
const polyline = (points, ox = 0, oy = 0) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(ox + x)} ${n(oy + y)}`).join("");

// ---------------------------------------------------------------------------------------------------
// Schematic Builder. (1) A fan placed on the schematic is bound by a leader to its tag: the element
// that follows a live value, in amber. (2) The library: a fan, a damper and a sign, each a component.
// (3) The schematic: a page of a tunnel section with the components placed on it (the fans in pairs,
// one over each lane), and its title strip.
// (4) The faceplate opened from that fan: a status line, and a command.
// ---------------------------------------------------------------------------------------------------

const schematics = ({ balloons }) =>
  compose(
    [
      // (2) The library of components.
      rect("o w", 16, 24, 48, 144),
      greek([[22, 32, 28]]),
      path("t", "M16 40H64M16 82H64M16 124H64"),
      rect("o w", 30, 57.5, 20, 7),
      arrow("t", 35, 45, 61, 2.5),
      damper(31, 96),
      rect("o w", 32, 136, 16, 12),
      path("o", "M40 148V156M35 156H45"),
      // Placed from the library onto the page.
      arrow("t", 68, 82, 96),
      // (3) The schematic page: one bore of two lanes, the portals, a vent shaft with its damper, lane
      // signals, two pairs of fans and a sensor, and the title strip of the sheet.
      rect("o w", 86, 24, 150, 144),
      path("t", "M86 154H236"),
      greek([[92, 161, 44]]),
      path("o", "M96 70H226M96 122H226M96 64V70M96 122V128M226 64V70M226 122V128"),
      path("d", "M96 96H226"),
      path("o", "M154 42V70M166 42V70"),
      damper(155, 49, 10, 10),
      signal(108, 83),
      signal(108, 109),
      circle("o w", 163, 122, 2.4),
      fan(130, 83),
      fan(130, 109),
      fan(196, 109),
      fan(196, 83, "a"),
      // (1) The fan's binding to its tag.
      path("t", "M196 79.5V40H248"),
      record(248, 32, 56, 16),
      // (4) The faceplate of that fan.
      path("t", "M204 83H248"),
      rect("o w", 248, 64, 56, 62),
      path("t", "M248 74H304"),
      greek([[253, 69, 28]]),
      circle("af", 256, 84, 2.5),
      greek([
        [262, 84, 30],
        [253, 94, 40],
      ]),
      rect("o w", 253, 106, 30, 12),
      greek([[258, 112, 20]]),
    ],
    balloons,
    [balloon(1, 276, 16, 276, 32), balloon(2, 40, 182, 40, 168), balloon(3, 161, 182, 161, 168), balloon(4, 276, 144, 276, 126)]
  );

// ---------------------------------------------------------------------------------------------------
// GIS. Two maps of one stretch of road, drawn from one set of overlays: a mainline, a local road across
// it and an off-ramp down to the local road. (1) In the Admin editor a device sits where its coordinates
// put it, read off the rulers. (2) The overlays are polylines: the one being edited shows its vertices.
// (3) The Ops map reads the same overlays, read-only (the padlock): the devices show their status,
// filled when live, and a raised incident appears in amber.
// ---------------------------------------------------------------------------------------------------

const MAP = 120;
const MAINLINE = [
  [0, 40],
  [36, 46],
  [72, 60],
  [120, 84],
];
const LOCAL_ROAD = [
  [66, 0],
  [54, 120],
];
const RAMP = [
  [30, 45],
  [42, 55],
  [50, 67],
  [58, 80],
];
const DEVICES = [
  [16, 56],
  [48, 36],
  [96, 60],
  [108, 92],
];
const PLACED = DEVICES[1];
const INCIDENT = [100, 74];

function roadMap(ox, oy) {
  return [
    rect("o w", ox, oy, MAP, MAP),
    path("b", polyline(MAINLINE, ox, oy)),
    path("o", polyline(LOCAL_ROAD, ox, oy)),
    path("o", polyline(RAMP, ox, oy)),
  ];
}

function editorMap(ox, oy) {
  const ticks = Array.from({ length: 9 }, (_, i) => 12 * (i + 1));
  const [px, py] = PLACED;
  return [
    ...roadMap(ox, oy),
    path("t", ticks.map((v) => `M${ox + v} ${oy}v3M${ox} ${oy + v}h3`).join("")),
    ...DEVICES.map(([x, y]) => rect("o w", ox + x - 3, oy + y - 3, 6, 6)),
    path("d", `M${ox + px} ${oy + 3}V${oy + py - 3}M${ox + 3} ${oy + py}H${ox + px - 3}`),
    ...RAMP.map(([x, y]) => rect("o w", ox + x - 2, oy + y - 2, 4, 4)),
  ];
}

function opsMap(ox, oy) {
  const [ix, iy] = INCIDENT;
  return [
    ...roadMap(ox, oy),
    ...DEVICES.map(([x, y], i) => (i === 3 ? rect("o w", ox + x - 3, oy + y - 3, 6, 6) : rect("of", ox + x - 3.6, oy + y - 3.6, 7.2, 7.2))),
    padlock(ox + 8, oy + 12, 9),
    path("af", `M${ox + ix} ${oy + iy - 4.5}l4.5 4.5-4.5 4.5-4.5-4.5z`),
  ];
}

const gis = ({ balloons }) =>
  compose(
    [...editorMap(24, 36), arrow("t", 150, 170, 96), ...opsMap(176, 36)],
    balloons,
    [balloon(1, 44, 16, 24 + PLACED[0] - 3, 36 + PLACED[1] - 3), balloon(2, 74, 182, 74, 105), balloon(3, 276, 182, 276, 114.5)]
  );

// ---------------------------------------------------------------------------------------------------
// Alarms and notifications. (1) A trend crosses its threshold: the rule becomes true, and the part of
// the trend above the line is the alarm, in amber. (2) The alarm's three states in a row: active (lit),
// acknowledged (ticked) and cleared (out), the last two with who and when under them. (3) The history,
// a ruled table with a filter in its head. (4) The message that leaves for a contact.
// ---------------------------------------------------------------------------------------------------

const alarms = ({ balloons }) =>
  compose(
    [
      // (1) The trend and its threshold.
      path("o", "M24 28V96H160"),
      path("c", "M24 52H160"),
      path("o", "M28 86L44 82L58 85L72 75L88 78L102 64L114 52"),
      path("a", "M114 52L126 42L140 38L156 41"),
      circle("a w", 114, 52, 3),
      arrow("t", 162, 182, 41),
      // (2) Active, acknowledged, cleared.
      rect("a w", 184, 30, 26, 22),
      circle("af", 197, 41, 4),
      arrow("t", 212, 227, 41),
      rect("o w", 229, 30, 26, 22),
      tick("o", 237, 36, 10),
      arrow("t", 257, 272, 41),
      rect("o w", 274, 30, 26, 22),
      circle("o", 287, 41, 4),
      greek([
        [229, 60, 22],
        [229, 65, 14],
        [274, 60, 22],
        [274, 65, 14],
      ]),
      // (3) The history: a head with a filter, and four rows.
      rect("o w", 24, 116, 136, 56),
      path("t", "M24 128H160M24 139H160M24 150H160M24 161H160"),
      greek([[30, 122, 40]]),
      path("o", "M142 119H154L150 123.5V127L146 125.5V123.5Z"),
      circle("of", 31, 133.5, 2),
      tick("o", 28, 141.5, 6),
      circle("o", 31, 155.5, 2),
      circle("of", 31, 166.5, 2),
      greek([133.5, 144.5, 155.5, 166.5].flatMap((y) => [
        [38, y, 54],
        [100, y, 36],
      ])),
      // (4) From the active alarm, a message to a contact.
      path("t", "M197 52V118"),
      rect("o w", 181, 118, 32, 20),
      path("t", "M181 118L197 130L213 118"),
      arrow("o", 217, 248, 128),
      rect("o w", 252, 106, 48, 44),
      person(276, 120),
    ],
    balloons,
    [balloon(1, 114, 16, 114, 52), balloon(2, 242, 16, 242, 30), balloon(3, 92, 184, 92, 172), balloon(4, 232, 152, 232, 128)]
  );

// ---------------------------------------------------------------------------------------------------
// Incidents and response plans. A road in plan, three lanes, traffic keeping left (the top lane is the
// kerbside one), with a chainage scale under it. (1) The incident, marked at its chainage. (2) Its log:
// one strip where checklist ticks, chat and fields follow one another. (3) A response plan: an ordered
// set of actions, each tied to a gantry. (4) The taper worked out from the chainage and the action:
// the closed lane, in amber. (5) The queue of one sign, ranked: the first is shown, the rest wait.
// ---------------------------------------------------------------------------------------------------

const ROAD = { top: 72, bottom: 108, lanes: [78, 90, 102] };
const GANTRIES = [70, 130];

const incidents = ({ balloons }) =>
  compose(
    [
      // (3) The plan, and its actions down to the gantries.
      rect("t", 38, 16, 124, 30),
      record(44, 23, 52, 16),
      record(104, 23, 52, 16),
      path("t", "M70 39V66M130 39V66"),
      // The road, its lanes and the way the traffic runs.
      path("o", `M20 ${ROAD.top}H300M20 ${ROAD.bottom}H300`),
      path("d", "M20 84H300M20 96H300"),
      ...ROAD.lanes.map((y) => arrow("t", 26, 42, y)),
      // Two gantries, a signal over each lane; the second shows the lane closed ahead.
      path("o", GANTRIES.map((x) => `M${x} 66V114`).join("")),
      ...GANTRIES.flatMap((x) => ROAD.lanes.map((y) => signal(x, y))),
      path("t", "M127.5 75.5l5 5m0-5l-5 5"),
      path("t", "M67.5 75.5l5 5m-3.5 0h3.5v-3.5"),
      // (4) The taper and the closed lane.
      path("a", "M182 72L214 84H272V72"),
      // (1) The incident, and its chainage on the scale.
      path("of", "M250 73.5L254.5 78L250 82.5L245.5 78Z"),
      path("d", "M250 84V118"),
      path("t", `M20 118H300${Array.from({ length: 15 }, (_, i) => `M${20 + i * 20} 118v4`).join("")}`),
      // (5) One sign's queue, ranked.
      path("t", "M130 114V134"),
      rect("o w", 106, 134, 48, 12),
      greek([[112, 140, 30]], "o"),
      rect("d", 106, 150, 48, 12),
      rect("d", 106, 166, 48, 12),
      greek([
        [112, 156, 26],
        [112, 172, 22],
      ]),
      // (2) The log strip: a tick, a message, a field, a tick, a message.
      rect("o w", 184, 140, 116, 24),
      path("t", "M207.2 140V164M230.4 140V164M253.6 140V164M276.8 140V164"),
      tick("o", 192.6, 149, 6),
      bubble(213.8, 147),
      greek([
        [236, 150, 12],
        [236, 154, 8],
      ]),
      tick("o", 262.2, 149, 6),
      bubble(283.4, 147),
    ],
    balloons,
    [
      balloon(1, 250, 50, 250, 73.5),
      balloon(2, 242, 182, 242, 164),
      balloon(3, 176, 31, 162, 31),
      balloon(4, 198, 50, 198, 78),
      balloon(5, 86, 156, 106, 156),
    ]
  );

// ---------------------------------------------------------------------------------------------------
// Scripting. (1) The sandbox, dashed, round the script: nothing of the host reaches in. (2) Two input
// tags and a period trigger go in; one output tag comes out, in amber, an ordinary tag. (3) A second
// script that would write the same tag is stopped short of it. (4) The runs, each a mark on a time
// axis, the newest at the right.
// ---------------------------------------------------------------------------------------------------

const CODE = [
  [120, 52, 44],
  [120, 58, 56],
  [128, 64, 48],
  [128, 70, 40],
  [136, 76, 44],
  [136, 82, 30],
  [128, 88, 36],
  [120, 94, 24],
  [120, 104, 52],
  [128, 110, 44],
  [128, 116, 34],
  [120, 122, 24],
];
// Runs on the period, and three more where an input changed.
const RUNS = [...Array.from({ length: 12 }, (_, i) => 108 + i * 16), 147, 211, 259].sort((a, b) => a - b);

const scripting = ({ balloons }) =>
  compose(
    [
      // (2) Two input tags and a period.
      record(16, 44, 56, 16),
      record(16, 72, 56, 16),
      clock(44, 120),
      // (1) The sandbox, and the script inside it.
      rect("d", 100, 32, 108, 116),
      rect("o w", 112, 42, 84, 96),
      greek(CODE),
      arrow("t", 72, 110, 52),
      arrow("t", 72, 110, 80),
      arrow("t", 54, 110, 120),
      // (2) Its one output: an ordinary tag.
      arrow("t", 196, 238, 72),
      record(240, 64, 64, 16, { cls: "a w" }),
      // (3) A second script that would write the same tag, stopped.
      rect("o w", 248, 112, 48, 30),
      greek([
        [254, 120, 30],
        [254, 126, 22],
        [260, 132, 24],
      ]),
      path("t", "M272 112V92M268.5 95.5L272 92L275.5 95.5"),
      path("o", "M265 92H279"),
      // (4) The runs on a time axis.
      arrow("t", 100, 300, 166),
      path("o", RUNS.map((x) => `M${x} 166V159`).join("")),
    ],
    balloons,
    [balloon(1, 154, 16, 154, 32), balloon(2, 44, 182, 44, 130), balloon(3, 298, 98, 279, 92), balloon(4, 220, 182, 220, 166)]
  );

// ---------------------------------------------------------------------------------------------------
// Training. (1) The scenario's timeline: the part already run (solid) and the part to come (dashed),
// with commands injected at their offsets and the reset step at the end (open). (2) The expected
// results: a window each, starting at its step, as tall as its weight, full credit to the target then
// falling to nothing at the limit. (3) One operator's run: where it is now, and the results already
// ticked. (4) The score, in amber, against the pass mark.
// ---------------------------------------------------------------------------------------------------

const INJECTIONS = [56, 112, 176, 232];
// [start, target, limit, weight as height]
const WINDOWS = [
  [56, 80, 96, 16],
  [112, 140, 164, 32],
  [176, 196, 212, 24],
  [232, 252, 268, 16],
];

const training = ({ balloons }) =>
  compose(
    [
      // (1) The timeline, the injected commands and the reset.
      path("o", "M24 40V48M24 44H200"),
      path("d", "M200 44H292"),
      ...INJECTIONS.map((x) => path("of", `M${x - 4} 37h8l-4 7z`)),
      path("o w", "M268 37h8l-4 7z"),
      // (2) The expected results, each tied to its step.
      path("t", "M24 104H292"),
      path("d", WINDOWS.map(([x, , , h]) => `M${x} 44V${104 - h}`).join("")),
      ...WINDOWS.map(([x, target, limit, h]) => path("o w", `M${x} 104V${104 - h}H${target}L${limit} 104Z`)),
      // (3) The operator, the run so far and the results ticked off.
      person(36, 76),
      path("t", "M200 47V104"),
      circle("of", 200, 44, 2.5),
      tick("o", 62, 91, 9),
      tick("o", 120, 82, 12),
      // (4) The score and the pass mark.
      path("t", "M24 150H292M24 146V154M292 146V154"),
      path("c", "M218 138V162"),
      path("a", "M24 150H244"),
      circle("af", 244, 150, 3),
    ],
    balloons,
    [balloon(1, 56, 16, 56, 37), balloon(2, 290, 78, 260, 96), balloon(3, 126, 126, 125, 91.6), balloon(4, 244, 182, 244, 153)]
  );

// ---------------------------------------------------------------------------------------------------
// AI assistant. (1) The chat panel of the Ops UI: a question, and the answer as it streams. (2) Twelve
// sources the model reads, the arrows one way only. (3) The boundary of your own systems, dash-dot,
// round all of it: the model's host is inside, and nothing crosses it.
// ---------------------------------------------------------------------------------------------------

const SOURCES = [232, 256, 280].flatMap((x) => [66, 84, 102, 120].map((y) => [x, y]));

const ai = ({ balloons }) =>
  compose(
    [
      // (3) The boundary of your own systems.
      rect("c", 12, 32, 296, 132),
      // (1) The chat panel.
      rect("o w", 28, 48, 104, 100),
      path("t", "M28 60H132"),
      greek([[34, 54, 36]]),
      rect("o w", 72, 68, 52, 16),
      path("o", "M116 84V88L112 84"),
      greek([
        [78, 73.8, 40],
        [78, 78.2, 24],
      ]),
      rect("o w", 36, 94, 80, 36),
      path("o", "M42 130V134L46 130"),
      greek([
        [42, 101, 66],
        [42, 107, 62],
        [42, 113, 68],
        [42, 119, 40],
      ]),
      path("o", "M85 116V122"),
      // The question goes to the model's host, the answer comes back.
      arrow("t", 132, 158, 80),
      arrow("t", 158, 134, 112),
      rect("o w", 160, 64, 48, 72),
      path("t", "M160 88H208M160 112H208"),
      ...[76, 100, 124].map((y) => circle("of", 167, y, 1.6)),
      greek([
        [173, 76, 28],
        [173, 100, 28],
        [173, 124, 28],
      ]),
      // (2) The twelve sources, read one way.
      ...SOURCES.map(([x, y]) => rect("o w", x, y, 18, 12)),
      greek(SOURCES.map(([x, y]) => [x + 4, y + 6, 10])),
      ...[72, 90, 108, 126].map((y) => arrow("t", 230, 210, y)),
    ],
    balloons,
    [balloon(1, 80, 16, 80, 48), balloon(2, 265, 16, 265, 66), balloon(3, 184, 182, 184, 164)]
  );

// ---------------------------------------------------------------------------------------------------
// Documentation and API. (1) The user manual, one part for each role, each with a reader on its cover
// and a picture of a real screen. (2) The API viewer: one list of routes, each with its method. (3) The
// specification, in amber, and a client generated from it, drawn as a component.
// ---------------------------------------------------------------------------------------------------

const MANUAL = [
  [16, 72],
  [40, 60],
  [64, 48],
];
const ROUTES = [40, 32, 44, 28, 36, 42, 30, 38];

const docs = ({ balloons }) =>
  compose(
    [
      // (1) The manual, by role.
      ...MANUAL.flatMap(([x, y]) => [
        rect("o w", x, y, 48, 64),
        person(x + 10, y + 9, 0.5),
        greek([
          [x + 6, y + 26, 32],
          [x + 6, y + 31, 36],
          [x + 6, y + 36, 26],
        ]),
        rect("o w", x + 6, y + 42, 36, 16),
        path("t", `M${x + 6} ${y + 46}h36`),
      ]),
      // (2) The API viewer.
      rect("o w", 132, 28, 76, 120),
      path("t", "M132 40H208"),
      greek([[138, 34, 32]]),
      ...ROUTES.map((_, i) => rect("o w", 138, 48 + i * 12, 12, 7)),
      greek(ROUTES.map((length, i) => [156, 51.5 + i * 12, length])),
      // (3) The specification, and a client generated from it.
      rect("a w", 232, 36, 56, 64),
      greek([
        [238, 46, 30],
        [244, 52, 26],
        [250, 58, 22],
        [250, 64, 28],
        [244, 70, 24],
        [250, 76, 26],
        [250, 82, 20],
        [238, 90, 34],
      ]),
      path("t", "M260 102V118M256.5 114.5L260 118L263.5 114.5"),
      rect("o w", 238, 122, 48, 30),
      rect("o w", 233, 128, 10, 5),
      rect("o w", 233, 139, 10, 5),
      greek([
        [250, 131, 28],
        [250, 136, 22],
        [250, 141, 26],
      ]),
    ],
    balloons,
    [balloon(1, 88, 16, 88, 48), balloon(2, 170, 182, 170, 148), balloon(3, 260, 16, 260, 36)]
  );

// ---------------------------------------------------------------------------------------------------
// Video analytics. A camera's picture of a dual carriageway, traffic keeping left: the carriageway on
// the left runs away from the camera, the one on the right comes towards it. (1) Vehicles found and
// followed: their boxes, and dots where each one was. (2) Two lane lines and a zone drawn over the
// picture, dashed. (3) A stopped vehicle, in amber, and its event under the picture, with a start and
// an end. (4) Everything stored, and read out.
// ---------------------------------------------------------------------------------------------------

const HORIZON = 60;
/** Where a line of the road that meets the foot of the picture at x reaches the height y. */
const sight = (x, y) => n(108 + (x - 108) * ((y - 52) / 88));
const roadLine = (x) => `M${x} 140L${sight(x, HORIZON)} ${HORIZON}`;
const TRAILS = [
  [86.2, 123],
  [84.4, 129],
  [82.4, 135.5],
  [82.2, 87.5],
  [79.3, 91.5],
  [119, 88],
  [118, 84.5],
  [116.9, 81],
  [152.4, 113],
  [148.7, 108],
];

const video = ({ balloons }) =>
  compose(
    [
      // The picture: the horizon, the verges and the median.
      rect("o w", 16, 28, 184, 112),
      path("t", `M16 ${HORIZON}H200`),
      path("o", [26, 100, 116, 190].map(roadLine).join("")),
      // (2) Lanes and a zone, drawn over it.
      path("d", [62, 154].map(roadLine).join("")),
      path("d", "M113.6 103L154.6 103L164.8 114L114.6 114Z"),
      // (1) Vehicles found, and where each one was.
      rect("o w", 80, 106, 16, 12),
      rect("o w", 81, 78.5, 7.5, 5.5),
      rect("o w", 117, 91.5, 11.5, 8.5),
      rect("o w", 157.2, 118.5, 18, 13.5),
      ...TRAILS.map(([x, y]) => circle("of", x, y, 1.1)),
      // (3) The stopped vehicle, and its event.
      rect("a w", 39, 120, 18.5, 14),
      arrow("t", 16, 200, 158),
      path("d", "M48 134V153"),
      path("a", "M48 153V163M48 158H120M120 153V163"),
      // (4) Stored, and out.
      arrow("t", 200, 228, 74),
      cylinder(232, 56, 40, 36),
      arrow("t", 272, 300, 68),
      arrow("t", 272, 300, 82),
    ],
    balloons,
    [balloon(1, 166, 182, 166, 132), balloon(2, 140, 16, 140, 103), balloon(3, 84, 182, 84, 158), balloon(4, 252, 16, 252, 56)]
  );

export const featureArt = {
  "feature-schematics": {
    title:
      "A library of components (a fan, a damper and a sign), a schematic page of a tunnel section with them placed on it, one fan bound by a leader to its tag, and the faceplate opened from that fan with a status line and a command",
    viewBox: "0 -0.75 320 200",
    draw: schematics,
  },
  "feature-gis": {
    title:
      "Two maps of one stretch of road drawn from the same overlays. In the editor, a device placed by its coordinates on the rulers and a ramp being edited at its vertices; on the operator's map, read-only, the devices showing their status and an incident marker",
    viewBox: "0 -0.75 320 200",
    draw: gis,
  },
  "feature-alarms": {
    title:
      "A trend crossing its threshold raises an alarm, which moves from active to acknowledged to cleared. Below, a ruled history with a filter, and a message leaving for a contact",
    viewBox: "2.2 0 320 200",
    draw: alarms,
  },
  "feature-incidents": {
    title:
      "A road in plan with an incident marked at its chainage, the taper that closes its lane, two gantries tied to the ordered actions of a response plan, one sign's ranked queue and the incident's log strip",
    viewBox: "0 2.9 320 200",
    draw: incidents,
  },
  "feature-scripting": {
    title:
      "A script inside a dashed sandbox, reading two input tags and a period and writing one output tag; a second script stopped short of writing the same tag; the runs as marks on a time axis",
    viewBox: "0.75 -0.75 320 200",
    draw: scripting,
  },
  "feature-training": {
    title:
      "A scenario's timeline with commands injected at their offsets and a reset at the end; below it the expected results as windows of different weights, the first two ticked off during one operator's run; and the score past the pass mark",
    viewBox: "0.75 -0.75 320 200",
    draw: training,
  },
  "feature-ai": {
    title:
      "Inside one boundary, a chat panel with a question and a streaming answer, the model's host it asks, and twelve sources the host reads one way only",
    viewBox: "0 -1.1 320 200",
    draw: ai,
  },
  "feature-docs": {
    title:
      "A user manual in three parts, one for each role; an API viewer listing the routes; and a specification with a client generated from it",
    viewBox: "-8 -0.75 320 200",
    draw: docs,
  },
  "feature-video": {
    title:
      "A camera's picture of a dual carriageway, traffic keeping left, with vehicles boxed and followed, lanes and a zone drawn over the picture, a stopped vehicle and its event with a start and an end, and the results stored and read out",
    viewBox: "-2.15 -0.75 320 200",
    draw: video,
  },
};
