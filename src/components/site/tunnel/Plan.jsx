import { cx } from "../ui";
import { OPENING } from "./opening";
import { CAM_X, MIMIC } from "./scene";

// The plan of the tunnel demo: one tube with two lanes, traffic running left
// to right. Australia drives on the left, so lane 1, the left lane, is the
// upper one. The equipment stands above the tube on a stem at its position:
// the message sign, the speed sign of each gantry and the jet fans. Sign faces
// are drawn as the driver sees them.
//
// The vehicles are those of the camera view. The demo moves them frame by
// frame through the nodes it keeps in `cars`; this component only draws them
// where the traffic opens.

const W = MIMIC.length;
const H = 256;
const LANE_Y = MIMIC.laneY;
const PORTAL = MIMIC.portal;
const SPEEDS = [80, 60, 40];
const CAMERA_X = Math.round(CAM_X);
/** From here on the camera takes in the whole width of the road. */
const IN_VIEW = CAMERA_X + 48;
/** The stopped vehicle is named half way between gantries 2 and 3, wherever it has come to rest between them. */
const NAMED_X = (MIMIC.gantries[1] + MIMIC.gantries[2]) / 2;

const EDGE = "#3B5470";
const HOUSING = "#020910";
const LED_AMBER = "#FFB829";
const ALERT = "#FF4D57";
/** The paints of the camera view as tones of the plan: white, silver, graphite, black, blue, red. */
const TONES = ["#F4F6F8", "#C9D3DD", "#93A2B3", "#73839A", "#AFC3D8", "#DCE3EA"];

// Lane control signals are LED matrices: seven by seven, as the driver sees them.
const FACES = {
  open: ["...X...", "...X...", "...X...", "X..X..X", ".X.X.X.", "..XXX..", "...X..."],
  closed: ["X.....X", ".X...X.", "..X.X..", "...X...", "..X.X..", ".X...X.", "X.....X"],
  merge: ["......X", ".....X.", "X...X..", "X..X...", "X.X....", "XX.....", "XXXXX.."],
};
const LIT = { open: "#2BD17E", closed: ALERT, merge: LED_AMBER };
const UNLIT = "#0D1C2C";

function LaneSignal({ x, y, state }) {
  return (
    <g transform={`translate(${x - 15},${y - 15})`}>
      <rect width="30" height="30" fill={HOUSING} stroke={EDGE} />
      <g className={cx("demo-led", state === "merge" && "blink")}>
        {FACES[state].map((row, r) =>
          row.split("").map((cell, c) => <rect key={`${r}-${c}`} x={2.8 + c * 3.6} y={2.8 + r * 3.6} width="2.8" height="2.8" fill={cell === "X" ? LIT[state] : UNLIT} />)
        )}
      </g>
    </g>
  );
}

/** The sign of the camera view: dark panel, red ring, white numerals. The three values cross-fade. */
function SpeedSign({ x, value }) {
  return (
    <g>
      <line x1={x} y1="62" x2={x} y2="84" stroke={EDGE} />
      <rect x={x - 24} y="14" width="48" height="48" fill={HOUSING} stroke={EDGE} />
      <circle cx={x} cy="38" r="17" fill="none" stroke="#F1553F" strokeWidth="4.5" />
      {SPEEDS.map((v) => (
        <text key={v} x={x} y="38" dy="0.35em" textAnchor="middle" className="demo-num demo-fade" style={{ opacity: v === value ? 1 : 0 }}>
          {v}
        </text>
      ))}
    </g>
  );
}

const CHEVRONS = [-42, -30, -18, -6, 6, 18].map((x) => `M${x} -4.5l4.5 4.5-4.5 4.5`).join("");

/** A jet fan in plan: the air moves through it, in the direction of the traffic, when it runs. */
function Fan({ x, on, clip, label }) {
  return (
    <g>
      <text x={x} y="34" textAnchor="middle" className="demo-label">
        {label}
      </text>
      <line x1={x} y1="62" x2={x} y2="84" stroke={EDGE} />
      <rect x={x - 24} y="44" width="48" height="18" fill={HOUSING} stroke={on ? LED_AMBER : EDGE} className="demo-stroke" />
      <g transform={`translate(${x},53)`} clipPath={`url(#${clip})`}>
        <g className={on ? "demo-airflow" : undefined}>
          <path d={CHEVRONS} fill="none" stroke={on ? LED_AMBER : "#5B6F86"} strokeWidth="1.5" strokeLinecap="square" className="demo-stroke" />
        </g>
      </g>
    </g>
  );
}

/**
 * @param {object} props
 * @param {string} props.uid makes the ids of this drawing its own
 * @param {number} props.speed the limit on the signs
 * @param {boolean} props.closed whether lane 2 is closed
 * @param {boolean} props.vent whether the jet fans run
 * @param {string[]} props.sign the two lines of the message sign
 * @param {string} props.phase where the story of the incident is
 * @param {null | { id: number }} props.held the vehicle in trouble
 * @param {{ current: Array }} props.cars the node of each vehicle, for the demo to move
 */
export function Plan({ uid, speed, closed, vent, sign, phase, held, cars }) {
  const ids = { wall: `wall-${uid}`, closure: `closure-${uid}`, fan: `fan-${uid}` };
  const raised = phase === "alarm" || phase === "running" || phase === "handled";
  const signal = (gantry, lane) => (lane === 1 || !closed ? "open" : gantry === 0 ? "merge" : "closed");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full"
      role="img"
      aria-label="Plan of a two-lane road tunnel: a message sign, three gantries with a speed sign and lane signals, two jet fans, a camera and moving traffic"
    >
      <defs>
        <pattern id={ids.wall} width="7" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-29.5)">
          <line x1="0.5" y1="0" x2="0.5" y2="12" stroke="#FFFFFF" strokeOpacity="0.22" />
        </pattern>
        <pattern id={ids.closure} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-29.5)">
          <line x1="1.5" y1="0" x2="1.5" y2="12" stroke={LED_AMBER} strokeWidth="3" />
        </pattern>
        <clipPath id={ids.fan}>
          <rect x="-22" y="-7.5" width="44" height="15" />
        </clipPath>
      </defs>

      {/* The road, in the open and inside the tube, and the stretch of it the camera takes in */}
      <rect x="0" y="96" width={W} height="108" fill="#071A2B" />
      <rect x={PORTAL.south} y="96" width={PORTAL.north - PORTAL.south} height="108" fill="#0B2236" />
      <path d={`M${CAMERA_X} 150 ${IN_VIEW} 96H${PORTAL.north}V204H${IN_VIEW}Z`} fill="#FFFFFF" fillOpacity="0.04" />
      <path d={`M0 96H${W}M0 204H${W}`} stroke="#FFFFFF" strokeOpacity="0.2" />
      <line x1="0" y1="150" x2={W} y2="150" stroke="#FFFFFF" strokeOpacity="0.3" strokeDasharray="14 12" />
      <path d="M18 122h20m-6.5-5.5 6.5 5.5-6.5 5.5M18 178h20m-6.5-5.5 6.5 5.5-6.5 5.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="square" />

      {/* The walls, hatched like a cut section, and the two portals */}
      <rect x={PORTAL.south} y="84" width={PORTAL.north - PORTAL.south} height="12" fill={`url(#${ids.wall})`} />
      <rect x={PORTAL.south} y="204" width={PORTAL.north - PORTAL.south} height="12" fill={`url(#${ids.wall})`} />
      <path d={`M${PORTAL.south} 84H${PORTAL.north}M${PORTAL.south} 96H${PORTAL.north}M${PORTAL.south} 204H${PORTAL.north}M${PORTAL.south} 216H${PORTAL.north}`} stroke="#FFFFFF" strokeOpacity="0.4" />
      <path d={`M${PORTAL.south} 76V224M${PORTAL.north} 76V224`} stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.5" />
      <text x={PORTAL.south + 6} y="242" className="demo-label">
        South portal
      </text>
      <text x={PORTAL.north - 6} y="242" textAnchor="end" className="demo-label">
        North portal
      </text>

      {/* The camera, and the edges of what it sees */}
      <path d={`M${CAMERA_X} 150 ${IN_VIEW} 96M${CAMERA_X} 150 ${IN_VIEW} 204`} fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeDasharray="3 4" />
      <line x1={CAMERA_X} y1="150" x2={CAMERA_X} y2="228" stroke="#FFFFFF" strokeOpacity="0.3" />
      <rect x={CAMERA_X - 4} y="146" width="8" height="8" fill="#9FB0C3" />
      <text x={CAMERA_X} y="242" textAnchor="middle" className="demo-label">
        Camera 2
      </text>

      {/* Message sign */}
      <line x1="105" y1="62" x2="105" y2="84" stroke={EDGE} />
      <rect x="10" y="14" width="190" height="48" fill={HOUSING} stroke={EDGE} />
      <g key={sign.join("/")} className="demo-swap">
        <text x="105" y="29" dy="0.35em" textAnchor="middle" className="demo-sign">
          {sign[0]}
        </text>
        <text x="105" y="47" dy="0.35em" textAnchor="middle" className="demo-sign">
          {sign[1]}
        </text>
      </g>

      {MIMIC.gantries.map((x) => (
        <SpeedSign key={x} x={x} value={speed} />
      ))}
      {MIMIC.fans.map((x, i) => (
        <Fan key={x} x={x} on={vent} clip={ids.fan} label={`Jet fan ${i + 1}`} />
      ))}

      {/* Closed lane */}
      {closed && <rect className="demo-swap" x={MIMIC.closureX} y="152" width={PORTAL.north - MIMIC.closureX} height="50" fill={`url(#${ids.closure})`} opacity="0.5" />}

      {/* Traffic. A vehicle in trouble shows its hazard lamps; once the alarm is raised it is marked. */}
      {OPENING.map((c) => {
        const mine = held !== null && held.id === c.id;
        const marked = mine && raised;
        return (
          <g
            key={c.id}
            ref={(node) => {
              cars.current[c.id] = node;
            }}
            transform={`translate(${c.x},${c.y - 8})`}
          >
            {marked && (
              <g className="demo-swap">
                <rect x="-9" y="-9" width={c.w + 18} height="34" fill="none" stroke={ALERT} strokeWidth="1.5" className={phase === "alarm" ? "blink" : undefined} />
                <line x1={c.w / 2} y1="25" x2={c.w / 2} y2="58" stroke={ALERT} strokeOpacity="0.75" />
              </g>
            )}
            <rect width={c.w} height="16" fill={marked ? ALERT : mine ? LED_AMBER : TONES[c.paint]} className={mine && !marked ? "blink" : undefined} />
            <rect x={c.w - 8} y="2.5" width="4" height="11" fill="#0B2842" opacity="0.4" />
          </g>
        );
      })}
      {raised && (
        <text x={NAMED_X} y="242" textAnchor="middle" className="demo-label demo-swap" style={{ fill: "#FF8088" }}>
          Stopped vehicle
        </text>
      )}

      {/* Gantries: one lane signal over each lane */}
      {MIMIC.gantries.map((x, i) => (
        <g key={x}>
          <line x1={x} y1="84" x2={x} y2="216" stroke="#FFFFFF" strokeOpacity="0.3" strokeDasharray="3 4" />
          <LaneSignal x={x} y={LANE_Y[1]} state={signal(i, 1)} />
          <LaneSignal x={x} y={LANE_Y[2]} state={signal(i, 2)} />
          <text x={x} y="242" textAnchor="middle" className="demo-label">
            Gantry {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
