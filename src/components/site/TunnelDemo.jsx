import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Button, cx } from "./ui";
import { Camera, nowLabel } from "./tunnel/Camera";
import { Plan } from "./tunnel/Plan";
import { SEED } from "./tunnel/opening";
import { MIMIC } from "./tunnel/scene";
import { createTraffic } from "./tunnel/traffic";

// One stretch of tunnel seen twice, by a camera (tunnel/Camera.jsx) and in
// plan (tunnel/Plan.jsx), from one simulation of its traffic
// (tunnel/traffic.js). The story has three steps and one button: a vehicle
// breaks down, the alarm is raised once it stands, and the operator runs the
// response plan. The speed limit, lane 2 and the ventilation can also be set
// by hand at any time.

const SPEEDS = [80, 60, 40];
const SIGN = {
  normal: ["DRIVE SAFELY", "HEADLIGHTS ON"],
  closed: ["LANE 2 CLOSED", "MERGE LEFT"],
  incident: ["INCIDENT AHEAD", "USE LANE 1"],
};
/** The one button of the story, by where the story is. */
const NEXT = {
  normal: { label: "Simulate incident", variant: "light" },
  slowing: { label: "Simulate incident", variant: "light", waits: true },
  alarm: { label: "Run plan", variant: "signal" },
  running: { label: "Run plan", variant: "signal", waits: true },
  handled: { label: "Clear incident", variant: "ghost" },
  clearing: { label: "Simulate incident", variant: "light", waits: true },
};

/**
 * The least time the button waits between two steps, in milliseconds: from the
 * breakdown to its alarm, and from clearing the incident to the next one. One
 * press is one step, so a double press never runs two.
 */
const BEAT = 900;

// Simulated acknowledgement time, in milliseconds.
function ackMs() {
  return 18 + Math.floor(Math.random() * 24);
}

const CELL = ["", "border-l border-white/20", "border-t border-white/20 md:border-l md:border-t-0", "border-l border-t border-white/20 md:border-t-0"];

/** One reading of the title strip: what it is, and its value now. */
function Readout({ index, label, value, light }) {
  return (
    <div className={cx("px-5 py-3.5 sm:px-6 sm:py-4", CELL[index])}>
      <dt className="text-note text-white/60">{label}</dt>
      <dd className="tabular mt-1 flex items-center gap-2.5 text-body font-medium">
        {light && <span aria-hidden="true" className={cx("size-2 transition-colors duration-normal ease-entrance", light)} />}
        <span key={value} className="demo-swap">
          {value}
        </span>
      </dd>
    </div>
  );
}

/** One row of the control desk: what is being set on the left, the control on the right. */
function Control({ label, hint, children }) {
  return (
    <div className="flex flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-white/12 px-5 py-4 last:border-b-0 sm:px-6">
      <div>
        <p className="text-body-s font-medium">{label}</p>
        <p className="text-note text-white/60">{hint}</p>
      </div>
      <div className="flex items-center gap-5">{children}</div>
    </div>
  );
}

/** A row of square keys, one of them pressed. */
function Keys({ label, options, value, onChange, disabled = false }) {
  return (
    <div role="group" aria-label={label} className={cx("inline-flex border border-white/30 transition-opacity duration-normal ease-entrance", disabled && "opacity-45")}>
      {options.map((option, i) => {
        const on = option.value === value;
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cx(
              "tabular h-11 min-w-[3.5rem] px-3.5 text-body-s font-medium transition-colors duration-fast ease-entrance focus-visible:relative focus-visible:z-10 disabled:pointer-events-none",
              i > 0 && "border-l border-white/30",
              on ? "bg-white text-navy" : "text-white/85 hover:bg-white/10 hover:text-white"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const LIGHT = { info: "bg-white/55", warn: "bg-signal-led", alert: "bg-stop-bright", done: "bg-go-bright" };

export function TunnelDemo() {
  const [speed, setSpeed] = useState(80);
  const [closed, setClosed] = useState(false);
  const [vent, setVent] = useState(false);
  const [signed, setSigned] = useState(false);
  // Where the story is: normal, slowing (a vehicle is in trouble), alarm (it stands), running (the plan), handled, clearing (back to normal).
  const [phase, setPhase] = useState("normal");
  const [held, setHeld] = useState(null);
  const [log, setLog] = useState([]);
  const [scrolls, setScrolls] = useState(false);

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const panel = useRef(null);
  const scroller = useRef(null);
  const cars = useRef([]);
  const camera = useRef(null);
  const traffic = useRef(null);
  /** What the frame loop reads: the state above, and how far the loop itself has taken the incident. */
  const live = useRef({ speed: 80, closed: false, phase: "normal", held: null, raised: false });
  const timers = useRef([]);

  useEffect(() => {
    Object.assign(live.current, { speed, closed, phase });
    if (camera.current) camera.current.touch();
  }, [speed, closed, phase, held]);

  const addLog = useCallback((text, kind = "info", answered = false) => {
    setLog((l) => [{ id: `${Date.now()}-${Math.random()}`, t: nowLabel(), text, kind, ms: answered ? ackMs() : 0 }, ...l].slice(0, 7));
  }, []);

  /** The vehicle in trouble has come to rest: the alarm is raised. */
  const stopped = useCallback(
    (car) => {
      setPhase("alarm");
      addLog("Alarm: stopped vehicle in lane 2, between gantries 2 and 3", "alert");
      // On a narrow screen only part of the plan is in view: bring the vehicle into it.
      const el = scroller.current;
      if (!el || el.scrollWidth <= el.clientWidth + 1) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const left = ((car.x + car.w / 2) / MIMIC.length) * el.scrollWidth - el.clientWidth / 2;
      el.scrollTo({ left: Math.max(0, left), behavior: still ? "auto" : "smooth" });
    },
    [addLog]
  );

  // The frame loop. The traffic moves, the plan follows it node by node, and
  // the camera is handed the same vehicles. It only runs while the panel is on
  // screen.
  useEffect(() => {
    const el = panel.current;
    if (!el) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sim = createTraffic({ seed: SEED, still });
    traffic.current = sim;
    const state = live.current;
    let raf = 0;
    let last = 0;
    let now = 0;
    let on = false;
    let fresh = true;
    let asked = -1; // when the incident was asked for, on the clock of the frames
    const step = (t) => {
      raf = requestAnimationFrame(step);
      const gap = fresh ? -1 : t - last;
      fresh = false;
      last = t;
      const dt = gap < 0 ? 0 : Math.min(0.05, gap / 1000);
      if (state.phase === "slowing" && !state.raised) {
        if (asked < 0) asked = t;
        // No vehicle may be well placed to stop in view just now: ask again every frame.
        const car = sim.stopOne();
        if (car && state.held !== car.id) {
          state.held = car.id;
          setHeld({ id: car.id });
        }
        // The alarm follows the breakdown by a beat even when the vehicle stands at once, as it does
        // where the traffic is held still.
        if (car && car.v === 0 && t - asked >= BEAT) {
          state.raised = true;
          stopped(car);
        }
      } else asked = -1;
      sim.step(dt, { limit: state.speed, closed: state.closed });
      now += dt;
      for (const c of sim.cars) {
        const node = cars.current[c.id];
        if (node) node.setAttribute("transform", `translate(${c.x.toFixed(1)},${(c.y - c.off - 8).toFixed(1)})`);
      }
      if (camera.current) camera.current.frame({ cars: sim.cars, speed: state.speed, closed: state.closed, now }, gap);
    };
    const start = () => {
      if (on) return;
      on = true;
      fresh = true;
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      on = false;
      cancelAnimationFrame(raf);
    };
    let observer = null;
    if (typeof IntersectionObserver === "undefined") start();
    else {
      observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { rootMargin: "120px 0px" });
      observer.observe(el);
    }
    return () => {
      if (observer) observer.disconnect();
      stop();
      traffic.current = null;
    };
  }, [stopped]);

  // Whether the plan is wider than its window, and so takes the keyboard to be scrolled.
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms, fn) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const planned = phase === "running" || phase === "handled";
  const raised = phase === "alarm" || planned;
  const sign = signed ? SIGN.incident : closed ? SIGN.closed : SIGN.normal;

  const changeSpeed = (value) => {
    if (value === speed) return;
    setSpeed(value);
    addLog(`Speed limit set to ${value} km/h`, "info", true);
  };

  const changeLane = (value) => {
    if (value === closed || planned) return;
    setClosed(value);
    addLog(value ? "Lane 2 closed from gantry 2" : "Lane 2 reopened", value ? "warn" : "info", true);
  };

  const changeVent = (value) => {
    if (value === vent) return;
    setVent(value);
    addLog(value ? "Ventilation set to boost" : "Ventilation back to normal", "info", true);
  };

  /** Step one: a vehicle gets into trouble. The frame loop picks it, and raises the alarm when it stands. */
  const simulate = () => {
    if (phase !== "normal") return;
    setPhase("slowing");
    addLog("Simulation: a vehicle breaks down in lane 2");
  };

  /** Step two, the operator's one decision: every device follows, a third of a second apart. */
  const runPlan = () => {
    if (phase !== "alarm") return;
    setPhase("running");
    addLog("Response plan started", "warn");
    later(350, () => {
      setClosed(true);
      addLog("Lane 2 closed from gantry 2", "warn", true);
    });
    later(700, () => {
      setSpeed(40);
      addLog("Speed limit set to 40 km/h", "info", true);
    });
    later(1050, () => {
      setVent(true);
      addLog("Ventilation set to boost", "info", true);
    });
    later(1400, () => {
      setSigned(true);
      addLog("Message sign: INCIDENT AHEAD, USE LANE 1", "info", true);
    });
    later(1750, () => {
      setPhase("handled");
      addLog("Plan complete: 4 actions from 1 operator decision", "done");
    });
  };

  /** Step three: the vehicle drives on and the tunnel goes back to normal. */
  const clear = () => {
    if (phase !== "handled") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (traffic.current) traffic.current.release();
    Object.assign(live.current, { held: null, raised: false });
    setPhase("clearing");
    later(BEAT, () => setPhase("normal"));
    setHeld(null);
    setClosed(false);
    setSpeed(80);
    setVent(false);
    setSigned(false);
    addLog("Incident cleared. Tunnel back to normal", "done");
  };

  const next = NEXT[phase];
  const act = phase === "normal" ? simulate : phase === "alarm" ? runPlan : phase === "handled" ? clear : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={panel} className="grid grid-cols-1 border border-white/20 bg-navy-night xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:grid-rows-[auto_auto_1fr]">
        {/* What the tunnel is doing now */}
        <dl className="grid grid-cols-2 border-b border-white/20 md:grid-cols-4">
          <Readout index={0} label="Tube" value="Northbound" />
          <Readout index={1} label="Speed limit" value={`${speed} km/h`} />
          <Readout index={2} label="Lane 2" value={closed ? "Closed" : "Open"} light={closed ? "bg-stop-bright" : "bg-go-bright"} />
          <Readout index={3} label="Ventilation" value={vent ? "Boost" : "Normal"} light={vent ? "bg-signal-led" : "bg-white/35"} />
        </dl>

        {/* The alarms, and the one button that moves the story on */}
        <div className="flex flex-col gap-3 border-b border-white/20 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-3 xl:border-l">
          <div className="min-w-0">
            <p className="text-note text-white/60">Active alarms</p>
            <p className="mt-1 flex items-center gap-2.5 text-body font-medium">
              <span aria-hidden="true" className={cx("size-2 shrink-0 transition-colors duration-normal ease-entrance", raised ? "bg-stop-bright" : "bg-white/35", phase === "alarm" && "blink")} />
              <span key={raised ? "raised" : "none"} className="demo-swap">
                {raised ? "Stopped vehicle, lane 2" : "None"}
              </span>
            </p>
          </div>
          {/* While the story moves on by itself the button waits, dimmed but not disabled: a disabled button drops the keyboard's focus, and the next step is on this same button. */}
          <Button size="sm" variant={next.variant} aria-disabled={next.waits ? true : undefined} onClick={act} className="w-full sm:w-auto sm:min-w-[11.75rem]">
            <span key={next.label} className="demo-swap">
              {next.label}
            </span>
          </Button>
        </div>

        <Camera link={camera} name="Camera 2, looking north" />

        {/* The plan */}
        <div className="demo-plan min-w-0 border-t border-white/20 xl:col-start-1 xl:row-start-3">
          <div ref={scroller} className="demo-scroll overflow-x-auto focus-visible:-outline-offset-2" tabIndex={scrolls ? 0 : undefined} role="group" aria-label="Plan of the tunnel. On a small screen it scrolls sideways.">
            <Plan uid={uid} speed={speed} closed={closed} vent={vent} sign={sign} phase={phase} held={held} cars={cars} />
          </div>
          <p className="demo-hint border-t border-white/12 px-5 py-2.5 text-note text-white/60">Drag sideways to see the whole tube.</p>
        </div>

        {/* The control desk and the event log */}
        <div className="grid grid-cols-1 border-t border-white/20 md:grid-cols-2 xl:col-start-2 xl:row-span-2 xl:row-start-2 xl:flex xl:flex-col xl:border-l xl:border-t-0">
          <div className="flex flex-col border-b border-white/20 md:border-b-0 md:border-r xl:border-b xl:border-r-0">
            <Control label="Speed limit" hint="km/h, all gantries">
              <Keys label="Speed limit" options={SPEEDS.map((v) => ({ value: v, label: String(v) }))} value={speed} onChange={changeSpeed} />
            </Control>
            <Control label="Lane 2" hint={planned ? "Closed by the plan" : "Signals at every gantry"}>
              <Keys
                label="Lane 2"
                options={[
                  { value: false, label: "Open" },
                  { value: true, label: "Closed" },
                ]}
                value={closed}
                onChange={changeLane}
                disabled={planned}
              />
            </Control>
            <Control label="Ventilation" hint="Jet fans 1 and 2">
              <Keys
                label="Ventilation"
                options={[
                  { value: false, label: "Normal" },
                  { value: true, label: "Boost" },
                ]}
                value={vent}
                onChange={changeVent}
              />
            </Control>
          </div>

          <div className="flex min-h-0 flex-col xl:flex-1">
            <div className="flex items-baseline justify-between gap-6 border-b border-white/12 px-5 py-3.5 sm:px-6">
              <h3 className="text-body-s font-medium">Event log</h3>
              <p className="text-note text-white/60">Newest first</p>
            </div>
            <div className="demo-log relative min-h-[16.5rem] xl:min-h-[8rem] xl:flex-1">
              <ul aria-live="polite" className="xl:absolute xl:inset-0 xl:overflow-hidden">
                {log.length === 0 && <li className="px-5 py-4 text-body-s text-white/60 sm:px-6">Simulate an incident, or set the speed limit, lane 2 or the ventilation by hand. Every command is confirmed by its field device and logged.</li>}
                <AnimatePresence initial={false} mode="popLayout">
                  {log.map((e) => (
                    <motion.li
                      key={e.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
                      className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-white/12 px-5 py-2.5 text-body-s sm:px-6"
                    >
                      <span className="tabular text-white/60">{e.t}</span>
                      <span aria-hidden="true" className={cx("size-2 self-center", LIGHT[e.kind])} />
                      <span className="text-white/90">{e.text}</span>
                      {e.ms > 0 && <span className="demo-ack tabular text-white/60">ack {e.ms} ms</span>}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-right text-note text-white/60">Illustrative simulation with simulated timings. The camera view is computer generated. Not the production interface.</p>
    </MotionConfig>
  );
}
