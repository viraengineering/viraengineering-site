import { arrow, balloon, circle, compose, greek, path, record, rect } from "./kit";

// Aplant. The product drawing: a schematic of a twin-bore road tunnel in plan, as an operator screen
// draws it (Schematic Builder): two bores of two lanes, the cross passages between them, jet fans,
// lane signals at the portals, sensors on the walls and the plant room the cables run to. The amber
// is the one jet fan the platform is running.
//
// Then two drawings of the integrations page: how commands go back down (`aplant-commands`) and how a
// new protocol arrives (`aplant-drivers`).

// Clear of the lane signals at the portals (62 and 258), and symmetric about the plant room's cable.
const FANS = [88, 160, 232];

/** A jet fan in plan: its casing, and the way it pushes the air, with the traffic (`dir` 1 east, -1 west). */
const fan = (x, y, cls = "o", dir = 1) =>
  rect(`${cls} w`, x - 8, y - 3.5, 16, 7) + path(cls === "a" ? "a" : "t", `M${x - 4 * dir} ${y}h${8 * dir}m${-2.5 * dir}-2.5 ${2.5 * dir} 2.5${-2.5 * dir} 2.5`);

/** A lane signal over a lane, seen from above: a square on its gantry arm. */
const signal = (x, y) => rect("o w", x - 3.5, y - 3.5, 7, 7);

/** A sensor on a wall. */
const sensor = (x, y) => circle("o w", x, y, 2.4);

const plan = () =>
  // The plant room, and the cable that runs from it along the tunnel.
  rect("o w", 140, 16, 40, 22) +
  path("t", "M146 23h20M146 28h14") +
  path("d", "M160 38V56") +
  // Two bores, each two lanes, walls and lane lines.
  path("o", "M20 56H300M20 88H300M20 112H300M20 144H300") +
  path("d", "M20 72H300M20 128H300") +
  // Headwalls at the portals.
  path("o", "M20 50V56M20 88V94M300 50V56M300 88V94M20 106V112M20 144V150M300 106V112M300 144V150") +
  // The direction of traffic: keep left, so the bores run opposite ways.
  arrow("t", 34, 50, 64) +
  arrow("t", 34, 50, 80) +
  arrow("t", 286, 270, 120) +
  arrow("t", 286, 270, 136) +
  // Cross passages between the bores, a door at each end.
  path("o", "M106 88V112M114 88V112M206 88V112M214 88V112") +
  path("t", "M106 92H114M106 108H114M206 92H214M206 108H214") +
  // Lane signals at each portal, one over each lane.
  signal(62, 64) +
  signal(62, 80) +
  signal(258, 120) +
  signal(258, 136) +
  // Sensors on the walls.
  sensor(110, 56) +
  sensor(210, 56) +
  sensor(110, 144) +
  sensor(210, 144) +
  // Jet fans under the crown of each bore; the amber one is running.
  fan(FANS[0], 72) +
  fan(FANS[2], 72) +
  FANS.map((x) => fan(x, 128, "o", -1)).join("") +
  fan(FANS[1], 72, "a");

// ---------------------------------------------------------------------------------------------------
// Commands go back down. A roadside sign, its driver, and the two ways a command reaches it: (1) a
// direct command straight through the driver; (2) slotted requests, which wait in the sign's own queue
// ranked by priority (the lines cross where the queue reorders them), and only the first is dispatched.
// The waiting slots are dashed: those commands are not sent yet. The amber is the one that is.
// ---------------------------------------------------------------------------------------------------

const SLOTS = [101, 121, 141];

const commands = ({ balloons }) =>
  compose(
    [
      // The sign on its post, and its driver.
      rect("o w", 252, 74, 48, 48),
      rect("t", 259, 81, 34, 34),
      path("o", "M276 122V170M264 170H288"),
      rect("o w", 222, 30, 12, 132),
      arrow("o", 234, 252, 98),
      // (1) A direct command.
      record(20, 36, 72, 16),
      arrow("o", 92, 222, 44),
      // (2) Three requests, and the queue that ranks them.
      record(20, 92, 72, 16),
      record(20, 116, 72, 16),
      record(20, 140, 72, 16),
      rect("t", 132, 95, 64, 66),
      path("t", `M92 100L138 ${SLOTS[1] + 7}M92 124L138 ${SLOTS[0] + 7}M92 148H138`),
      rect("d", 138, SLOTS[1], 52, 14),
      rect("d", 138, SLOTS[2], 52, 14),
      rect("a w", 138, SLOTS[0], 52, 14),
      arrow("a", 190, 222, SLOTS[0] + 7),
    ],
    balloons,
    [balloon(1, 157, 20, 157, 44), balloon(2, 164, 182, 164, 161)]
  );

// ---------------------------------------------------------------------------------------------------
// A new protocol is a new driver. The platform, and under it six drivers plugged in the same way, each
// down to its own kind of device: controllers, a server, a network switch, a roadside sign. A seventh,
// dashed in amber, is being added in the same shape: the platform grows sideways.
// ---------------------------------------------------------------------------------------------------

/** The left edge of each driver, 30 units wide. The last one is the new driver. */
const DRIVERS = [25, 65, 105, 145, 185, 225, 265];

const controller = (x) => rect("o w", x + 4, 144, 22, 18) + path("t", `M${x + 11} 144v18M${x + 18} 144v18`);
const server = (x) => rect("o w", x + 4, 144, 22, 18) + greek([[x + 8, 150, 14], [x + 8, 156, 14]]);
const networkSwitch = (x) =>
  rect("o w", x + 3, 150, 24, 12) + [0, 1, 2, 3].map((i) => rect("t", x + 6 + i * 5, 154.5, 3, 3)).join("");
const roadSign = (x) => rect("o w", x + 7, 144, 16, 12) + path("o", `M${x + 15} 156V162M${x + 10} 162H${x + 20}`);

/** The device under each driver, in the order of the protocols: S7, OPC UA, Modbus, SNMP, gRPC, TSI-SP-003. */
const DEVICES = [controller, server, controller, networkSwitch, server, roadSign];
const deviceTop = (i) => (DEVICES[i] === networkSwitch ? 150 : 144);

const drivers = () =>
  // The platform, the same contract for every driver: one stub down to each.
  rect("o w", 24, 38, 272, 30) +
  greek([
    [32, 49, 52],
    [32, 56, 30],
  ]) +
  DRIVERS.slice(0, 6)
    .map(
      (x, i) =>
        path("o", `M${x + 15} 68V88`) +
        rect("o w", x, 88, 30, 26) +
        greek([
          [x + 6, 98, 18],
          [x + 6, 104, 11],
        ]) +
        path("t", `M${x + 15} 114V${deviceTop(i)}`) +
        DEVICES[i](x)
    )
    .join("") +
  // The new driver and its device, not there yet.
  path("ad", "M280 68V88") +
  rect("ad", 265, 88, 30, 26) +
  path("ad", "M280 114V144") +
  rect("ad", 269, 144, 22, 18);

export const aplant = {
  aplant: {
    title: "Schematic of a twin-bore road tunnel in plan: two bores of two lanes, cross passages, jet fans, lane signals, wall sensors and the plant room",
    // The plan is wide and short (its lines run from 16 to 150), so the frame moves up to centre it,
    // as every drawing sits centred in its frame.
    viewBox: "0 -17 320 200",
    draw: plan,
  },
  "aplant-commands": {
    title:
      "A direct command goes straight through the driver to a roadside sign. Three slotted requests wait in the sign's own queue, ranked by priority, and only the first is dispatched through the driver",
    // Its ink runs from 12.4 to 190 with the balloons: the frame moves one unit down to centre it.
    viewBox: "0 1 320 200",
    draw: commands,
  },
  "aplant-drivers": {
    title:
      "Six drivers plugged into the platform the same way, each to its own kind of device: controllers, a server, a network switch and a roadside sign. A seventh, dashed, is being added in the same shape",
    // A low drawing (its ink runs from 38 to 163) beside a headline: the frame is cut to 160 high around
    // it, still centred, so it does not float in air. The width stays 320, the scale of every drawing.
    viewBox: "0 20 320 160",
    draw: drivers,
  },
};
