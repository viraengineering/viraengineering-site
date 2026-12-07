import { useEffect, useRef, useState } from "react";
import { Picture, cx } from "../ui";

// The camera of the tunnel demo.
//
// A picture of the empty bore and, over it, the live view (view.js): the
// traffic and the lit signs, drawn from the same camera. The live view is
// fetched and built only when the demo comes near the screen, in a quiet
// moment. Where it runs slowly it is drawn smaller, and in the end only the
// signs are kept live, so the page around it never stutters for its sake.
// Where it cannot run at all, the signs are drawn on a plain canvas, and where
// not even that, the picture stands on its own. The plan shows the traffic
// in every case.

/** How large the live view is drawn, as a share of the pixels it covers. Each step is about half the work of the one before. */
const STEPS = [1, 0.75, 0.56, 0.42];
const NONE = [];

/** The time of day, as the event log and the camera write it. */
export function nowLabel() {
  return new Date().toLocaleTimeString("en-AU", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** The time on the picture, as on any camera of a control room: the clock the event log is written by. */
function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setTime(nowLabel());
      timer = window.setTimeout(tick, 1005 - (Date.now() % 1000));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  if (!time) return null;
  return <p className="demo-swap tabular absolute right-0 top-0 bg-navy-night/80 px-3 py-1.5 text-note text-white/85 sm:px-4">{time}</p>;
}

/**
 * @param {object} props
 * @param {{ current: null | { frame: Function, touch: Function } }} props.link how the demo hands the camera each frame of the traffic
 * @param {string} props.name what the camera is called on the plan
 */
export function Camera({ link, name, className = "" }) {
  const cell = useRef(null);
  const stage = useRef(null);
  const host = useRef(null);

  useEffect(() => {
    const el = cell.current;
    const box = stage.current;
    const into = host.current;
    if (!el || !box || !into) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // ?camera=full, signs, flat or still shows one way of drawing, whatever the machine.
    const asked = new URLSearchParams(window.location.search).get("camera");
    const born = performance.now();
    let view = null;
    let plain = null; // draws the signs alone, with no need of WebGL
    let canvas = null;
    let gone = false;
    let cancelIdle = null;
    let width = box.clientWidth;
    let level = 0;
    let signsOnly = asked === "signs";
    let dirty = true;
    let shown = false;
    let lit = "";
    let fading = 0;
    let spent = 0;
    let frames = 0;
    let slow = 0;
    let settle = 0;
    let hold = 0;
    let sized = true;

    const size = () => {
      if (!view) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      view.resize(width, signsOnly ? dpr : dpr * STEPS[level]);
      dirty = true;
    };
    /** Lays a canvas over the picture and starts a drawing on it. Null where the drawing cannot start. */
    const stand = (make) => {
      canvas = document.createElement("canvas");
      canvas.className = "demo-canvas";
      canvas.setAttribute("aria-hidden", "true");
      into.appendChild(canvas);
      let made = null;
      try {
        made = make(canvas);
      } catch {
        made = null;
      }
      if (!made) {
        canvas.remove();
        canvas = null;
      }
      return made;
    };
    /** Without the live view, the signs alone are drawn over the picture. */
    const fallBack = () => {
      view = plain ? stand(plain) : null;
      signsOnly = true;
      shown = false;
      size();
    };
    const lost = () => {
      // The graphics context is gone, and the canvas it drew on is of no more use.
      if (canvas) canvas.remove();
      canvas = null;
      view = null;
      if (!gone) fallBack();
    };
    const start = ({ createView, createSigns }) => {
      cancelIdle = null;
      if (gone) return;
      plain = createSigns;
      view = asked === "flat" ? null : stand((on) => createView(on, { still: reduce, onLost: lost }));
      if (!view) {
        fallBack();
        return;
      }
      // Without a graphics card, start from the smallest drawing.
      if (view.software && asked !== "full") level = STEPS.length - 1;
      size();
    };
    const build = () => {
      import("./view").then(
        (engine) => {
          if (gone) return;
          if ("requestIdleCallback" in window) {
            const id = window.requestIdleCallback(() => start(engine), { timeout: 1500 });
            cancelIdle = () => window.cancelIdleCallback(id);
          } else {
            const id = window.setTimeout(() => start(engine), 150);
            cancelIdle = () => window.clearTimeout(id);
          }
        },
        () => {}
      );
    };
    /** The live view is shown once it has drawn and the picture under it has arrived. */
    const ready = () => {
      const img = box.querySelector("img");
      return !img || (img.complete && img.naturalWidth > 0) || performance.now() - born > 6000;
    };
    /**
     * The pace of the frames, taken over three quarters of a second at a time.
     * Under some 24 frames a second twice running, and the drawing is made
     * smaller. A screen held at 30 frames a second to save power is left alone.
     */
    const pace = (gap) => {
      if (gap < 0 || gap > 1500) {
        // the first frame, or the page has been away
        settle = 6;
        spent = 0;
        frames = 0;
        return;
      }
      if (settle > 0) {
        settle -= 1;
        return;
      }
      spent += gap;
      frames += 1;
      if (spent < 750 || frames < 3) return;
      const mean = spent / frames;
      spent = 0;
      frames = 0;
      const last = level === STEPS.length - 1;
      if (mean <= (last ? 50 : 42)) {
        slow = 0;
        return;
      }
      slow += 1;
      if (slow < 2 && mean < 120) return;
      slow = 0;
      settle = 6;
      if (last) {
        // Too slow even so. The vehicles are left to the plan: the live view fades out, and comes back with the signs alone.
        signsOnly = true;
        shown = false;
        sized = false;
        canvas.removeAttribute("data-on");
        hold = performance.now() + 750;
        return;
      }
      level = mean >= 120 ? STEPS.length - 1 : level + 1;
      size();
    };

    link.current = {
      /** One frame: the traffic, what the signs show, and how long the frame before took. */
      frame(state, gap) {
        if (!view || performance.now() < hold) return;
        if (!sized) {
          sized = true;
          size();
        }
        const key = `${state.speed}/${state.closed}`;
        if (key !== lit) {
          lit = key;
          dirty = true;
          fading = state.now + 0.3;
        }
        // The pace is taken before drawing, so that a drawing made smaller is drawn again in the same frame.
        if (!reduce && !signsOnly && asked !== "full") pace(gap);
        if (!view || performance.now() < hold) return;
        const moving = !reduce && !signsOnly;
        if (moving || dirty || !shown || (!view.flat && state.now < fading)) {
          view.draw({ cars: signsOnly ? NONE : state.cars, speed: state.speed, closed: state.closed, now: state.now });
          dirty = false;
          if (!shown && ready()) {
            shown = true;
            canvas.setAttribute("data-on", "");
          }
        }
      },
      /** Something has changed that a still view would not notice by itself. */
      touch() {
        dirty = true;
      },
    };

    let near = null;
    if (asked !== "still") {
      if (typeof IntersectionObserver === "undefined") build();
      else {
        near = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            near.disconnect();
            build();
          },
          { rootMargin: "900px 0px" }
        );
        near.observe(el);
      }
    }
    const watch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            width = box.clientWidth;
            size();
          });
    if (watch) watch.observe(box);

    return () => {
      gone = true;
      link.current = null;
      if (near) near.disconnect();
      if (watch) watch.disconnect();
      if (cancelIdle) cancelIdle();
      if (view) view.dispose();
      if (canvas) canvas.remove();
    };
  }, [link]);

  return (
    <div
      ref={cell}
      className={cx("demo-camera", className)}
      role="img"
      aria-label={`${name}. A simulated camera view from inside the tunnel: two lanes run north under gantries 2 and 3, with the lane signals and the speed limit lit above them.`}
    >
      <div ref={stage} className="demo-stage">
        <div className="absolute inset-0">
          <Picture name="tunnel-camera" sizes="(min-width: 1440px) 52rem, (min-width: 1280px) 57vw, (min-width: 1024px) 93vw, (min-width: 640px) 125vw, 167vw" className="h-full w-full" />
        </div>
        <div ref={host} className="absolute inset-0" />
      </div>
      <p className="absolute left-0 top-0 bg-navy-night/80 px-3 py-1.5 text-note text-white/85 sm:px-4">{name}</p>
      <Clock />
    </div>
  );
}
