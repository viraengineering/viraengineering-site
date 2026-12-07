import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import media from "@/content/media.json";
import { columnsFor, scatter } from "./modules";
import { useStill } from "./still";
import { cx } from "./ui";

/**
 * A pinned sequence of stages over one photograph box: scrolling moves the handle along the rail; at each tick the
 * next photograph arrives in squares, the stage word slides and the copy
 * cross-fades. The stage names are buttons that jump to their stage, and the
 * handle on the rail is the stroke of the Vira mark.
 *
 * Reduced motion, or a window under 560px tall: nothing pins. The names work
 * as tabs and the photographs switch without the squares.
 *
 * items: [{ name, text, image, alt, focus: [x, y] }] with image a key of
 * content/media.json and focus the point of the photograph to keep in frame.
 */

/** The squares land over this long, in a fixed scattered order. */
const LANDING = 900;
/** Landing plus the longest single fade: after this the photograph underneath is swapped. */
const SETTLE = 1500;

const srcSetOf = (m) => m.sizes.map((s) => `${s.src} ${s.w}w`).join(", ");
const focusOf = (item) => item.focus ?? [0.5, 0.5];

/** One photograph cut into windows: every square shows its own part of the same frame. */
function Squares({ size, item, url, run }) {
  const m = media[item.image];
  const cols = columnsFor(size.w);
  const s = Math.ceil(size.w / cols);
  const rows = Math.ceil(size.h / s);
  const aspect = m.w / m.h;
  const width = Math.max(size.w, size.h * aspect);
  const height = width / aspect;
  const [fx, fy] = focusOf(item);
  const left = (size.w - width) * fx;
  const top = (size.h - height) * fy;
  const squares = [];
  for (let r = 0; r < rows; r += 1) {
    for (let k = 0; k < cols; k += 1) {
      squares.push(
        <span
          key={`${k}-${r}`}
          style={{
            left: k * s,
            top: r * s,
            width: s,
            height: s,
            backgroundImage: `url(${url})`,
            backgroundSize: `${width}px ${height}px`,
            backgroundPosition: `${left - k * s}px ${top - r * s}px`,
            "--d": `${Math.round(scatter(k * 13 + r * 7 + run * 3) * LANDING)}ms`,
          }}
        />
      );
    }
  }
  return (
    <div aria-hidden="true" className="stage-squares">
      {squares}
    </div>
  );
}

export function Stages({ items, caption, className = "" }) {
  const n = items.length;
  const track = useRef(null);
  const box = useRef(null);
  const rail = useRef(null);
  const images = useRef([]);
  const timer = useRef(0);
  const current = useRef(0);
  const runs = useRef(0);
  const still = useStill();
  const [pinned, setPinned] = useState(false);
  const [stage, setStage] = useState(0);
  const [base, setBase] = useState(0);
  const [arrival, setArrival] = useState(null);
  const [size, setSize] = useState(null);

  // The box in whole pixels: the squares are laid out on them, with no seams.
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () =>
      setSize((prev) => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        return prev && prev.w === w && prev.h === h ? prev : { w, h };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The stage name is set as large as the room beside the text allows (.stage-frame). How wide the
  // longest name runs is measured here, in ems, once the type has loaded: a name changed in the
  // content still fits. The figure goes on the frame, which sizes the name and places the text from it.
  useEffect(() => {
    const words = box.current?.querySelector(".stage-words");
    const frame = words?.closest(".stage-frame");
    if (!words || !frame) return undefined;
    let live = true;
    const measure = () => {
      if (!live) return;
      const em = parseFloat(getComputedStyle(words).fontSize);
      const widest = Math.max(0, ...Array.from(words.children, (word) => word.offsetWidth));
      if (em > 0 && widest > 0) frame.style.setProperty("--word", (widest / em + 0.04).toFixed(3));
    };
    measure();
    document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [items]);

  // Pinned only with motion on and a window tall enough to hold the block.
  useEffect(() => {
    if (still) {
      setPinned(false);
      return undefined;
    }
    const query = window.matchMedia("(min-height: 560px)");
    const sync = () => setPinned(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [still]);

  // Fetch and decode the photographs before the block arrives, or the first pass shows empty squares.
  useEffect(() => {
    const el = track.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        images.current.forEach((img) => {
          if (!img) return;
          img.loading = "eager";
          img.decode?.().catch(() => {});
        });
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const goTo = useCallback(
    (next) => {
      const from = current.current;
      if (next === from) return;
      current.current = next;
      setStage(next);
      window.clearTimeout(timer.current);
      if (still) {
        setBase(next);
        setArrival(null);
        return;
      }
      // Whatever was still landing is finished at once; then the next photograph arrives in squares.
      setBase(from);
      const m = media[items[next].image];
      const url = images.current[next]?.currentSrc || m.sizes[Math.min(1, m.sizes.length - 1)].src;
      runs.current += 1;
      setArrival({ run: runs.current, to: next, url });
      timer.current = window.setTimeout(() => {
        setBase(next);
        setArrival(null);
      }, SETTLE);
    },
    [items, still]
  );

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });

  // Each stage gets an equal share of the pin. The handle reaches a stage's
  // tick as that stage starts; the last stage holds the final share.
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (!pinned || still) return;
    // Where nothing pins, the track is no taller than the window and the reading means nothing:
    // it comes out as 1, which would open the block on its last stage.
    const el = track.current;
    if (!el || el.offsetHeight <= window.innerHeight) return;
    rail.current?.style.setProperty("--t", Math.min(1, (p * n) / (n - 1)).toFixed(4));
    goTo(Math.min(n - 1, Math.floor(p * n)));
  });

  // Not pinned: the rail follows the chosen tab.
  useEffect(() => {
    if (!pinned) rail.current?.style.setProperty("--t", String(stage / (n - 1)));
  }, [pinned, stage, n]);

  const jump = (index) => {
    const el = track.current;
    if (!pinned || !el) {
      goTo(index);
      return;
    }
    const top = el.getBoundingClientRect().top + window.scrollY;
    const length = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (length * (index + 0.04)) / n, behavior: "smooth" });
  };

  return (
    <div ref={track} className={cx("stages-track", className)} style={{ "--stages": n }}>
      <div className="stages-stage">
        <div className="wrap">
          <ol className="sr-only">
            {items.map((item) => (
              <li key={item.name}>
                {item.name}: {item.text}
              </li>
            ))}
          </ol>

          <div className="stage-frame relative">
            <div ref={box} className="stage-box">
              {items.map((item, i) => {
                const m = media[item.image];
                const [fx, fy] = focusOf(item);
                return (
                  <img
                    key={item.name}
                    ref={(el) => {
                      images.current[i] = el;
                    }}
                    src={m.sizes[Math.min(1, m.sizes.length - 1)].src}
                    srcSet={srcSetOf(m)}
                    sizes="(min-width: 1520px) 1360px, (min-width: 640px) calc(100vw - 2.5rem), 170vw"
                    alt={i === stage ? item.alt : ""}
                    aria-hidden={i === stage ? undefined : "true"}
                    width={m.w}
                    height={m.h}
                    loading="lazy"
                    decoding="async"
                    className={cx("stage-photo absolute inset-0 h-full w-full object-cover", i === base ? "opacity-100" : "opacity-0")}
                    style={{ objectPosition: `${fx * 100}% ${fy * 100}%`, backgroundColor: m.color }}
                  />
                );
              })}
              {arrival && size && <Squares key={arrival.run} size={size} item={items[arrival.to]} url={arrival.url} run={arrival.run} />}

              {/* The veil behind the two labels (.stage-veil): they read on any photograph, a white light fitting right behind them included. */}
              <div aria-hidden="true" className="stage-veil absolute inset-x-0 top-0" />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-b from-navy-night/0 to-navy-night/80" />

              <p aria-hidden="true" className="tabular absolute left-5 top-5 text-body-s font-medium text-white/90 lg:left-7 lg:top-6">
                Stage {stage + 1} of {n}
              </p>
              <p className="absolute right-5 top-[1.375rem] text-note text-white/80 lg:right-7 lg:top-[1.625rem]">{caption}</p>

              <div aria-hidden="true" className="stage-words">
                {items.map((item, i) => (
                  <p key={item.name} className="stage-word" data-state={i === stage ? "current" : i < stage ? "past" : "next"}>
                    {item.name}
                  </p>
                ))}
              </div>
            </div>

            {/* On the photograph from tablets up; under it, in ink, on phones. */}
            <div aria-hidden="true" className="stage-note mt-5 grid md:absolute md:right-7 md:mt-0 md:w-[17rem] lg:right-8 lg:w-[20.5rem]">
              {items.map((item, i) => (
                <p key={item.name} data-on={i === stage} className="stage-text col-start-1 row-start-1 self-end text-body text-slate md:text-white/85">
                  {item.text}
                </p>
              ))}
            </div>
          </div>

          <div ref={rail} className="stages-rail">
            <span aria-hidden="true" className="absolute inset-x-0 top-[7px] h-px bg-navy/20" />
            <span aria-hidden="true" className="stages-bar absolute left-0 top-[6px] h-[3px] bg-navy" />
            {items.map((item, i) => (
              <span
                key={item.name}
                aria-hidden="true"
                className="absolute top-[3px] h-[9px] w-px bg-navy/40"
                style={i === n - 1 ? { right: 0 } : { left: `${(i / (n - 1)) * 100}%` }}
              />
            ))}
            <span aria-hidden="true" className="stages-handle absolute top-0 h-4 w-2 bg-signal" />
            <ol className="absolute inset-x-0 top-5">
              {items.map((item, i) => {
                const last = i === n - 1;
                return (
                  <li
                    key={item.name}
                    className={cx("absolute", i > 0 && !last && "max-sm:-translate-x-1/2")}
                    style={last ? { right: 0 } : { left: `${(i / (n - 1)) * 100}%` }}
                  >
                    <button
                      type="button"
                      aria-current={i === stage ? "step" : undefined}
                      onClick={() => jump(i)}
                      className={cx(
                        "block whitespace-nowrap py-2.5 text-body-s transition-colors duration-normal ease-entrance",
                        i === stage ? "text-navy" : "text-meta hover:text-navy"
                      )}
                    >
                      <span aria-hidden="true" className="tabular mr-2 hidden text-meta sm:inline">
                        {i + 1}
                      </span>
                      {item.name}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
