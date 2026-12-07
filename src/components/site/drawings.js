// Line drawings of the six kinds of plant, authored for this site.
// Each one is the inside of an <svg viewBox="0 0 320 200">. One whose ink does not sit centred in that
// frame moves its own `viewBox` (measured ink bounds), so drawings side by side hold one middle.
//
// Drawn like a sheet (classes in index.css, under ".plot"):
//   o  object line          t  thin line            d  dashed (clearance, hidden)
//   c  dash-dot centre line h  hatching, at the 60.5 degrees of the Vira mark
//   b  busbar               w  white fill, to sit over hatching
//   a  amber: the one device in the drawing that the platform looks after
// Order matters: the drawing is plotted element by element, in this order.

export const VIEW_BOX = "0 0 320 200";

const TAN = Math.tan((29.5 * Math.PI) / 180);
const n = (v) => Number(v.toFixed(1));

/** Parallel lines at the angle of the mark, clipped to a shape. `box` is [x, y, width, height] around it. */
function hatch(id, shape, [x, y, w, h], gap = 7) {
  const dx = h * TAN;
  let lines = "";
  for (let sx = x - dx; sx < x + w; sx += gap) lines += `<line x1="${n(sx)}" y1="${y + h}" x2="${n(sx + dx)}" y2="${y}"/>`;
  return `<clipPath id="${id}"><path d="${shape}" clip-rule="evenodd"/></clipPath><g class="h" clip-path="url(#${id})">${lines}</g>`;
}

/** Short ticks under a ground line. */
const ground = (id, x, y, w) => hatch(id, `M${x} ${y}h${w}v6h${-w}z`, [x, y, w, 6], 9);

/** One turbine blade from the hub at (cx, cy): `angle` in degrees clockwise from straight up. */
function blade(cx, cy, angle, length) {
  const a = (angle * Math.PI) / 180;
  const along = [Math.sin(a), -Math.cos(a)];
  const across = [Math.cos(a), Math.sin(a)];
  const at = (r, half) => `${n(cx + along[0] * r + across[0] * half)} ${n(cy + along[1] * r + across[1] * half)}`;
  const k = length / 50;
  return `<path class="o w" d="M${at(3, 1.2 * k)}L${at(length * 0.22, 2.6 * k)}L${at(length, 0.5 * k)}L${at(length, -0.5 * k)}L${at(length * 0.22, -1.4 * k)}L${at(3, -1.2 * k)}Z"/>`;
}

/** A turbine seen from the front: tapered tower, three blades, and the nacelle in amber when it is the device. */
function turbine(x, hubY, length, first, device = false) {
  const k = length / 50;
  const tower = `<path class="o w" d="M${n(x - 4.6 * k)} 170L${n(x - 1.9 * k)} ${n(hubY + 4 * k)}H${n(x + 1.9 * k)}L${n(x + 4.6 * k)} 170"/>`;
  const nacelle = device ? `<rect class="a w" x="${n(x - 6.5 * k)}" y="${n(hubY - 5.5 * k)}" width="${n(13 * k)}" height="${n(11 * k)}"/>` : "";
  const blades = [0, 120, 240].map((turn) => blade(x, hubY, first + turn, length)).join("");
  const hub = `<circle class="${device ? "a" : "o"} w" cx="${x}" cy="${hubY}" r="${n(device ? 3.4 * k : 4.4 * k)}"/>`;
  return tower + nacelle + blades + hub;
}

const TUNNEL_OUTER = "M56 184V104A104 78 0 0 1 264 104V184Z";
const TUNNEL_INNER = "M70 168V104A90 64 0 0 1 250 104V168Z";

const STATION_OUTER = "M34 34H286V184H34Z";
const STATION_INNER = "M44 44H276V174H44Z";
const STATION_SLAB = "M44 98H276V104H44Z";

const DAM_BODY = "M146 170L150 44H168V62L238 170Z";

const feeder = (x, device) =>
  `<path class="o" d="M${x} 72V86"/><rect class="${device ? "a" : "o"}" x="${x - 6}" y="86" width="12" height="12"/><path class="o" d="M${x} 98V112"/>`;
const transformer = (x) =>
  `<circle class="o" cx="${x}" cy="122" r="10"/><circle class="o" cx="${x}" cy="136" r="10"/><path class="o" d="M${x} 146V166M${x - 4} 160l4 6 4-6"/>` +
  `<path class="t" d="M${x + 10} 136H${x + 22}V146M${x + 16} 146H${x + 28}M${x + 18.5} 150H${x + 25.5}M${x + 21} 154H${x + 23}"/>`;
const outgoing = (x) => `<path class="o" d="M${x - 3} 118H${x + 3}M${x} 132L${x + 8} 119M${x} 132V166M${x - 4} 160l4 6 4-6"/><path class="o" d="M${x} 112V118"/>`;

export const DRAWINGS = {
  tunnel: {
    viewBox: "0 3 320 200",
    title: "Cross-section of a two-lane road tunnel with jet fans under the crown",
    art:
      hatch("hx-tunnel", TUNNEL_OUTER + TUNNEL_INNER, [56, 26, 208, 158]) +
      `<path class="o" d="${TUNNEL_OUTER}"/><path class="o" d="${TUNNEL_INNER}"/>` +
      `<path class="o" d="M70 158H88V168M250 158H232V168"/>` +
      `<circle class="o w" cx="160" cy="176" r="4"/>` +
      `<path class="c" d="M160 12V196"/>` +
      `<path class="d" d="M100 168V116H148V168M172 168V116H220V168"/>` +
      `<path class="o" d="M72 92H248"/>` +
      `<rect class="o w" x="116" y="92" width="16" height="16"/><rect class="o w" x="188" y="92" width="16" height="16"/>` +
      `<path class="t" d="M124 96v8m-3-3 3 3 3-3M196 96v8m-3-3 3 3 3-3"/>` +
      `<path class="t" d="M118 47.5V56.5M130 43.8V56.5M190 43.8V56.5M202 47.5V56.5"/>` +
      `<circle class="a" cx="124" cy="68" r="13"/><circle class="a" cx="124" cy="68" r="3.5"/>` +
      `<circle class="a" cx="196" cy="68" r="13"/><circle class="a" cx="196" cy="68" r="3.5"/>`,
  },
  gantry: {
    title: "Elevation of a motorway gantry with a message sign and three lane signals",
    art:
      ground("hx-gantry", 16, 168, 288) +
      `<path class="o" d="M16 168H304"/>` +
      `<path class="o" d="M24 168L27 150H31L34 168M286 168L289 150H293L296 168"/>` +
      `<path class="o w" d="M46 168V70H54V168M266 168V70H274V168"/>` +
      `<path class="o" d="M40 168V162H60V168M260 168V162H280V168"/>` +
      `<path class="o" d="M38 50H282V70H38Z"/>` +
      `<path class="t" d="M38 70${Array.from({ length: 12 }, (_, i) => `L${n(38 + (i + 1) * (244 / 12))} ${i % 2 ? 70 : 50}`).join("")}"/>` +
      `<path class="o" d="M124 44V50M196 44V50"/><rect class="o" x="112" y="20" width="96" height="24"/>` +
      `<path class="t" d="M122 29H198M122 35H178"/>` +
      `<path class="c" d="M100 114V182M160 114V182M220 114V182"/>` +
      `<path class="t" d="M92 70V78M108 70V78M152 70V78M168 70V78M212 70V78M228 70V78"/>` +
      `<rect class="o" x="86" y="78" width="28" height="28"/><rect class="o" x="146" y="78" width="28" height="28"/>` +
      `<path class="t" d="M100 85v14m-5-5 5 5 5-5M160 85v14m-5-5 5 5 5-5"/>` +
      `<rect class="a" x="206" y="78" width="28" height="28"/><path class="a" d="M220 85v14m-5-5 5 5 5-5"/>`,
  },
  station: {
    title: "Section through an underground station with an island platform",
    art:
      ground("hx-station-ground", 12, 26, 296) +
      `<path class="o" d="M12 26H308"/>` +
      hatch("hx-station", STATION_OUTER + STATION_INNER + STATION_SLAB, [34, 34, 252, 150]) +
      `<path class="o" d="${STATION_OUTER}"/><path class="o" d="${STATION_INNER}"/><path class="o" d="${STATION_SLAB}"/>` +
      `<path class="c" d="M160 12V196"/>` +
      `<rect class="t" x="52" y="44" width="30" height="12"/><rect class="t" x="238" y="44" width="30" height="12"/>` +
      `<path class="o w" d="M120 174V146H200V174"/>` +
      `<path class="t" d="M120 146V104M200 146V104"/>` +
      `<path class="o w" d="M134 98V44H138V98M182 98V44H186V98M134 146V104H138V146M182 146V104H186V146"/>` +
      `<path class="o" d="M73 174v-4h3v4M88 174v-4h3v4M229 174v-4h3v4M244 174v-4h3v4"/>` +
      `<path class="d" d="M218 170V112H258V170"/>` +
      `<path class="o w" d="M62 168V120L67 112H97L102 120V168Z"/>` +
      `<rect class="t" x="69" y="121" width="26" height="18"/><path class="t" d="M68 152h6M90 152h6M66 168v2.5h32V168"/>` +
      `<path class="a" d="M152 104V114M168 104V114"/><rect class="a" x="144" y="114" width="32" height="11"/>`,
  },
  substation: {
    viewBox: "0 -10.5 320 200",
    title: "Single-line diagram of a substation: an incomer, a busbar and four feeders",
    art:
      `<path class="o" d="M160 12V30M156 19l4 6 4-6"/>` +
      `<path class="o" d="M157 30H163M160 44L168 31M160 44V48"/>` +
      `<rect class="o" x="154" y="48" width="12" height="12"/><path class="o" d="M160 60V72"/>` +
      `<path class="b" d="M36 72H284"/>` +
      `<rect class="c" x="46" y="80" width="228" height="24"/>` +
      feeder(64) +
      feeder(192) +
      feeder(256) +
      transformer(64) +
      outgoing(128) +
      outgoing(192) +
      transformer(256) +
      feeder(128, true),
  },
  windfarm: {
    title: "Elevation of a wind farm: three turbines, a met mast and the collector cable to the substation",
    art:
      ground("hx-windfarm", 12, 170, 296) +
      `<path class="o" d="M12 170H308"/>` +
      `<path class="c" d="M112 170V185H291V170M200 170V185M262 170V185"/>` +
      `<path class="o" d="M40 170V92M33 92H47"/><path class="t" d="M37 108H43M37 124H43M37 140H43M37 156H43M40 106L22 170M40 106L58 170"/>` +
      `<circle class="o" cx="33" cy="89.5" r="2.2"/><circle class="o" cx="47" cy="89.5" r="2.2"/>` +
      `<path class="o w" d="M282 170V156H300V170"/><path class="t" d="M282 160H300"/>` +
      turbine(262, 112, 27, -38) +
      turbine(200, 92, 37, 24) +
      turbine(112, 66, 50, -14, true),
  },
  dam: {
    viewBox: "0 4 320 200",
    title: "Section through a concrete dam with its outlet gate",
    art:
      ground("hx-dam-ground", 12, 170, 296) +
      `<path class="o" d="M12 170H308"/>` +
      hatch("hx-dam", DAM_BODY, [146, 44, 92, 126]) +
      `<path class="o" d="${DAM_BODY}"/>` +
      `<path class="o" d="M12 58H149.5M229 156H308"/>` +
      `<path class="o" d="M65 50H75L70 57ZM265 148H275L270 155Z"/>` +
      `<path class="t" d="M62 63H78M65 67H75M262 161H278M265 165H275"/>` +
      `<path class="o w" d="M147 147H223V155H147Z"/>` +
      `<path class="c" d="M128 151H244"/>` +
      `<path class="o w" d="M184 135V127A4.5 4.5 0 0 1 193 127V135Z"/>` +
      `<path class="a" d="M162 145.5V44"/><rect class="a w" x="155" y="33" width="14" height="11"/>` +
      `<path class="a w" d="M155 145L169 157V145L155 157Z"/>`,
  },
};
