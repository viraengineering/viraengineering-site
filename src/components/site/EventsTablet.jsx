import { cx } from "./ui";

const SEVERITY = { S1: "#ef4444", S2: "#f97316", S3: "#f59e0b", S4: "#22c55e" };
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const ROW = 60;
const TOP = 156;
const EDGE = 436;

/** A state of an event as the Ops UI marks it: a tinted chip that ends at `right`. Returns the chip and where it starts. */
function chip(label, right, y, rgb, ink) {
  const w = label.length * 6.8 + 12;
  const x = right - w;
  return {
    x,
    node: (
      <g key={label}>
        <rect x={x} y={y} width={w} height="17" rx="3.5" fill={`rgb(${rgb} / 0.14)`} stroke={`rgb(${rgb} / 0.5)`} strokeWidth="0.75" />
        <text x={x + w / 2} y={y + 12.2} textAnchor="middle" fontSize="9.5" fontWeight="700" letterSpacing="0.4" fill={ink}>
          {label}
        </text>
      </g>
    ),
  };
}

/**
 * Aplant's active events as a list on a tablet: an illustration beside the product's screenshot,
 * drawn as one picture so it keeps its proportions at any size.
 *
 *   title, unack, live, clock, search, count  the words of the screen
 *   events  [{ name, device?, type, severity, acked, time }], at most seven
 *   alt     what the picture shows, for someone who cannot see it
 */
export function EventsTablet({ title, unack, live, clock, search, count, events, alt, className = "" }) {
  return (
    <svg viewBox="0 0 480 660" role="img" aria-label={alt} className={cx("tablet block h-auto", className)}>
      <defs>
        <linearGradient id="tablet-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a3a7ae" />
          <stop offset="0.16" stopColor="#44474d" />
          <stop offset="0.5" stopColor="#1c1d21" />
          <stop offset="0.84" stopColor="#4b4e54" />
          <stop offset="1" stopColor="#a6aab1" />
        </linearGradient>
        <linearGradient id="tablet-key" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7b7f86" />
          <stop offset="1" stopColor="#2c2e32" />
        </linearGradient>
        <linearGradient id="tablet-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.015" />
          <stop offset="0.401" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="tablet-screen">
          <rect x="24" y="24" width="432" height="612" rx="12" />
        </clipPath>
      </defs>

      <rect x="372" y="0" width="46" height="5" rx="1.5" fill="url(#tablet-key)" />
      <rect x="475" y="72" width="5" height="34" rx="1.5" fill="url(#tablet-key)" />
      <rect x="475" y="114" width="5" height="34" rx="1.5" fill="url(#tablet-key)" />
      <rect x="3" y="3" width="474" height="654" rx="34" fill="url(#tablet-rim)" />
      <rect x="5.5" y="5.5" width="469" height="649" rx="31.5" fill="none" stroke="#fff" strokeOpacity="0.2" />
      <rect x="8" y="8" width="464" height="644" rx="29" fill="#050608" />
      <circle cx="240" cy="16" r="3" fill="#0d1422" />
      <circle cx="239.2" cy="15.2" r="0.9" fill="#3a4a6b" />

      <g clipPath="url(#tablet-screen)">
        <rect x="24" y="24" width="432" height="612" fill="#0e1116" />

        <text x="44" y="48" fontSize="12.5" fontWeight="600" fill="#fff">
          {clock}
        </text>
        <g fill="#fff">
          <rect x="386" y="43.5" width="3" height="4.5" rx="0.8" />
          <rect x="391" y="41" width="3" height="7" rx="0.8" />
          <rect x="396" y="38.5" width="3" height="9.5" rx="0.8" />
          <rect x="401" y="36" width="3" height="12" rx="0.8" />
          <rect x="411.5" y="37" width="24" height="11" rx="3.2" fill="none" stroke="#fff" strokeOpacity="0.45" />
          <rect x="413.3" y="38.8" width="16" height="7.4" rx="1.8" />
        </g>

        <text x="44" y="94" fontSize="24" fontWeight="600" fill="#f4f6f9">
          {title}
        </text>
        <rect x="298" y="75" width="76" height="23" rx="11.5" fill="rgb(239 68 68 / 0.16)" stroke="rgb(239 68 68 / 0.5)" strokeWidth="0.75" />
        <circle cx="311" cy="86.5" r="3.2" fill="#ef4444" />
        <text x="320" y="90.5" fontSize="11" fontWeight="600" fill="#fecaca">
          {unack}
        </text>
        <rect x="381" y="75" width="55" height="23" rx="11.5" fill="rgb(255 255 255 / 0.04)" stroke="rgb(255 255 255 / 0.16)" strokeWidth="0.75" />
        <circle cx="394" cy="86.5" r="3.2" fill="#60a5fa" />
        <text x="402" y="90.3" fontSize="10.5" fontWeight="700" letterSpacing="0.5" fill="#d5dae2">
          {live}
        </text>

        <rect x="44" y="112" width="392" height="30" rx="6" fill="rgb(255 255 255 / 0.03)" stroke="rgb(255 255 255 / 0.14)" strokeWidth="0.75" />
        <text x="56" y="131" fontSize="11.5" fill="#6b7380">
          {search}
        </text>

        {events.map((event, i) => {
          const t = TOP + i * ROW;
          const ack = event.acked ? chip("ACK", EDGE, t + 12, "96 165 250", "#93c5fd") : chip("UNACK", EDGE, t + 12, "234 179 8", "#facc15");
          const active = chip("ACTIVE", ack.x - 5, t + 12, "239 68 68", "#f87171");
          return (
            <g key={event.name}>
              <line x1="24" x2="456" y1={t} y2={t} stroke="#fff" strokeOpacity="0.08" />
              <rect x="44" y={t + 12} width="30" height="18" rx="3.5" fill={SEVERITY[event.severity]} fillOpacity="0.2" />
              <rect x="44" y={t + 12} width="3.5" height="18" fill={SEVERITY[event.severity]} />
              <text x="61" y={t + 25} textAnchor="middle" fontSize="10.5" fontWeight="600" fontFamily={MONO} fill="#e7eaef">
                {event.severity}
              </text>
              <text x="88" y={t + 26} fontSize="15" fontWeight="500" fill="#f2f4f7">
                {event.name}
              </text>
              <text x="88" y={t + 45} fontSize="11.5" fontFamily={MONO} fill={event.device ? "#7ab8ff" : "#8b93a1"}>
                {event.device ?? event.type}
              </text>
              <text x={EDGE} y={t + 45} textAnchor="end" fontSize="11.5" fontFamily={MONO} fill="#7d8593">
                {event.time}
              </text>
              {active.node}
              {ack.node}
            </g>
          );
        })}
        <line x1="24" x2="456" y1={TOP + events.length * ROW} y2={TOP + events.length * ROW} stroke="#fff" strokeOpacity="0.08" />

        <text x="44" y="603" fontSize="11" fill="#7d8593">
          {count}
        </text>
        <rect x="180" y="622" width="120" height="4" rx="2" fill="#fff" fillOpacity="0.5" />
        <rect x="24" y="24" width="432" height="612" fill="url(#tablet-sheen)" />
      </g>
    </svg>
  );
}
