import { Fragment, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import media from "@/content/media.json";
import { hero } from "@/content/aplant";
import { cta } from "@/content/site";
import { SCROLL_SPRING } from "./PageHero";
import { RiseVeil } from "./modules";
import { useStill } from "./still";
import { Button, TextLink, cx } from "./ui";

/**
 * The opening scene of the Aplant overview. One pinned photograph of a road tunnel; scrolling pushes
 * slowly towards the vanishing point and runs a response plan: the signs in
 * the picture go from 80 to 40, lane 2 closes, the fans go to boost.
 *
 * Everything drawn over the photograph is positioned in the photograph's own
 * coordinates (percent of its width and height), so it stays glued to the
 * signs and fans at any crop and through the zoom.
 *
 * On load the photograph fades in over its placeholder and settles, the
 * headline is uncovered, then the lede and the actions arrive: all from the
 * stylesheet, so it runs before the page hydrates.
 *
 * When the scene is over and the stage scrolls away, page-coloured squares
 * rise over the photograph and it dissolves into the page.
 *
 * Reduced motion, or no JavaScript: a still frame of normal height.
 */

const IMAGE = media["hero-tunnel"];
export const HERO_SRCSET = IMAGE.sizes.map((s) => `${s.src} ${s.w}w`).join(", ");
export const HERO_SIZES = "(min-aspect-ratio: 16/9) 100vw, 177vh";

// Measured on the photograph (2688 × 1520).
const SIGN_SIZE = 3.62;
const LANE_1 = { x: 71.17, y: 38.15 };
const LANE_2 = { x: 83.62, y: 38.12 };
const FANS = { x: 65.4, y: 21.2 };
const VANISHING_POINT = "79% 66%";

/** 0 normal · 1 signs blank · 2 speed 40 · 3 lane 2 closed, plan complete */
const stageAt = (p) => (p < 0.27 ? 0 : p < 0.31 ? 1 : p < 0.42 ? 2 : 3);

// The two headlines change over behind an edge that leans like the course line.
const LEAN = "1.4em";
const edge = (f) => [`calc(${f.toFixed(4)} * (100% + ${LEAN}))`, `calc(${f.toFixed(4)} * (100% + ${LEAN}) - ${LEAN})`];
/** Keeps what is to the right of the edge: the first headline leaves from the left. */
const leaving = (f) => {
  if (f <= 0) return "none";
  const [top, bottom] = edge(f);
  return `polygon(${top} -10%, 200% -10%, 200% 110%, ${bottom} 110%)`;
};
/** Keeps what is to the left of the edge: the second headline is uncovered from the left. */
const arriving = (f) => {
  if (f >= 1) return "none";
  const [top, bottom] = edge(f);
  return `polygon(-10% -10%, ${top} -10%, ${bottom} 110%, -10% 110%)`;
};

function Sign({ at, stage, closes = false }) {
  const cross = closes && stage >= 3;
  const speed = stage >= 2 && !cross;
  return (
    <div
      className="absolute blur-[0.3px] [container-type:inline-size]"
      style={{ left: `${at.x}%`, top: `${at.y}%`, width: `${SIGN_SIZE}%`, aspectRatio: "1", transform: "translate(-50%, -50%)" }}
    >
      {/* These shapes copy the signs in the photograph, so they keep the corners and rings the real ones have. */}
      <div
        className={cx("absolute inset-0 rounded-[5%] bg-[#05070a] ring-1 ring-[#1d2229] transition-opacity duration-150 ease-entrance", stage >= 1 ? "opacity-100" : "opacity-0")}
      />
      <div
        className={cx("absolute inset-[11.5%] rounded-full transition-opacity duration-200 ease-entrance", speed ? "opacity-100" : "opacity-0")}
        style={{ border: "9.5cqw solid #f1553f", boxShadow: "0 0 9cqw rgb(241 85 63 / 0.55), inset 0 0 7cqw rgb(241 85 63 / 0.3)" }}
      >
        <span
          className="absolute inset-0 grid place-items-center font-semibold text-white"
          style={{ fontSize: "37cqw", letterSpacing: "-0.03em", textShadow: "0 0 7cqw rgb(255 255 255 / 0.45)" }}
        >
          40
        </span>
      </div>
      <svg viewBox="0 0 100 100" className={cx("absolute inset-[13%] transition-opacity duration-200 ease-entrance", cross ? "opacity-100" : "opacity-0")}>
        <path
          d="M20 20 80 80M80 20 20 80"
          fill="none"
          stroke="#ff4438"
          strokeWidth="12.5"
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 5px rgb(255 68 56 / 0.75))" }}
        />
      </svg>
    </div>
  );
}

/** A callout on the photograph: a leader line and a two-cell tag, like a reference on a drawing. */
function Tag({ at, side, show, label, value, inverse, still }) {
  const left = side === "left";
  return (
    <motion.div
      className={cx("absolute hidden items-center lg:flex", left && "flex-row-reverse")}
      style={{
        left: `${at.x}%`,
        top: `${at.y}%`,
        x: left ? "-100%" : "0%",
        y: "-50%",
        scale: still ? 1 : inverse,
        transformOrigin: left ? "100% 50%" : "0% 50%",
      }}
    >
      <span className={cx("h-px w-8 bg-white/60 transition-transform duration-500 ease-entrance", left ? "origin-right" : "origin-left", show ? "scale-x-100" : "scale-x-0")} />
      <span className={cx("flex items-stretch whitespace-nowrap bg-navy-night/85 text-note leading-none transition-opacity duration-500 ease-entrance", show ? "opacity-100" : "opacity-0")}>
        <span className="px-2.5 py-2 text-white/75">{label}</span>
        <span className="border-l border-white/25 px-2.5 py-2 font-medium text-white">{value}</span>
      </span>
    </motion.div>
  );
}

export function Hero() {
  const track = useRef(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  // 0 when the pin lets go, 1 when the stage has left the screen.
  const { scrollYProgress: letGo } = useScroll({ target: track, offset: ["end end", "end start"] });
  const [stage, setStage] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (still) return;
    const next = stageAt(p);
    setStage((current) => (current === next ? current : next));
  });

  // Everything that follows the scroll goes through a soft spring: a notched wheel moves the scene in one glide, not in steps.
  const smooth = useSpring(scrollYProgress, SCROLL_SPRING);
  const scale = useTransform(smooth, [0, 1], [1, 1.14]);
  const inverse = useTransform(scale, (s) => 1 / s);
  const out = useTransform(smooth, [0.1, 0.26], [0, 1], { clamp: true });
  const back = useTransform(smooth, [0.5, 0.68], [0, 1], { clamp: true });
  const titleOut = useTransform(out, leaving);
  const titleIn = useTransform(back, arriving);
  const introOpacity = useTransform(smooth, [0.04, 0.18], [1, 0]);
  const planRun = useTransform(smooth, [0, 0.42], [0, 1], { clamp: true });

  return (
    <section ref={track} aria-label="Introduction" className="hero-track relative w-full bg-navy-night">
      {/* The stage declares the header theme, not the track: the bar stays clear for as long as the scene is pinned. */}
      <div data-header-theme="photo" className="hero-stage sticky top-0 w-full overflow-hidden bg-navy-night text-white [container-type:size]">
        <motion.div
          aria-hidden="true"
          className="hero-scene bg-cover"
          style={{ backgroundColor: IMAGE.color, backgroundImage: `url(${IMAGE.lqip})`, ...(still ? null : { scale, transformOrigin: VANISHING_POINT }) }}
        >
          {/* Photograph and overlays settle together, so the signs never leave their place in the picture. */}
          <div className="settle absolute inset-0" style={{ transformOrigin: VANISHING_POINT }}>
            <img
              data-fade=""
              suppressHydrationWarning
              src={IMAGE.sizes[1].src}
              srcSet={HERO_SRCSET}
              sizes={HERO_SIZES}
              alt=""
              width={IMAGE.w}
              height={IMAGE.h}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full"
            />
            <Sign at={LANE_1} stage={stage} />
            <Sign at={LANE_2} stage={stage} closes />
            <Tag at={FANS} side="left" show={stage >= 3} inverse={inverse} still={still} {...hero.tags.fans} />
            <Tag at={{ x: LANE_1.x - SIGN_SIZE / 2 - 0.3, y: LANE_1.y }} side="left" show={stage >= 2} inverse={inverse} still={still} {...hero.tags.speed} />
            <Tag at={{ x: LANE_2.x + SIGN_SIZE / 2 + 0.3, y: LANE_2.y }} side="right" show={stage >= 3} inverse={inverse} still={still} {...hero.tags.lane} />
          </div>
        </motion.div>

        {/* Legibility shades: under the header, under the headline, behind the left column. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-navy-night/70 to-navy-night/0" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[76%] bg-gradient-to-b from-navy-night/0 via-navy-night/55 to-navy-night lg:h-[66%] lg:via-navy-night/40 lg:to-navy-night/85" />
        <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[56%] bg-gradient-to-r from-navy-night/60 to-navy-night/0 lg:block" />

        {/* On a phone the gantry takes the band under the header (index.css), so the note goes to the foot of the stage, level with the last line. */}
        <p
          aria-hidden="true"
          className="enter-fade absolute bottom-8 right-[var(--gutter)] text-note text-white/65 md:bottom-auto md:top-[calc(var(--header-h)+1rem)]"
          style={{ "--enter-delay": "1100ms" }}
        >
          {hero.note}
        </p>
        <p className="sr-only">{hero.description}</p>

        <div className="absolute inset-x-0 bottom-0">
          <div className="wrap relative pb-7 lg:pb-10">
            {/* The label leaves with the headline, behind the same leaning edge. */}
            <motion.div style={still ? undefined : { clipPath: titleOut }}>
              <p className="enter-fade text-body-s font-medium text-white/85" style={{ "--enter-delay": "80ms" }}>
                {hero.label}
              </p>
              <h1 className="course-lines mt-5 font-display text-h1 font-light lg:mt-6" data-course="play" style={{ "--course-delay": "250ms" }}>
                <span className="course-flow">
                  {hero.title.map((line, i) => (
                    <Fragment key={line}>
                      {i > 0 && " "}
                      <span className="course" data-course="play" style={{ "--course-delay": `${250 + i * 450}ms` }}>
                        {line}
                      </span>
                    </Fragment>
                  ))}
                </span>
              </h1>
            </motion.div>
            <div inert={stage > 0}>
              <motion.div style={still ? undefined : { opacity: introOpacity }} className="mt-6 lg:mt-8">
                <p className="enter max-w-[35rem] text-body-l text-white/85" style={{ "--enter-delay": "900ms" }}>
                  {hero.lede}
                </p>
                <div className="enter mt-7 flex flex-wrap items-center gap-x-7 gap-y-3" style={{ "--enter-delay": "1050ms" }}>
                  <Button to={cta.to} variant="light">
                    {cta.label}
                  </Button>
                  <TextLink to={hero.secondary.to} tone="navy">
                    {hero.secondary.label}
                  </TextLink>
                </div>
              </motion.div>
            </div>

            {/* The second line is a paragraph: the page keeps one h1. */}
            {!still && (
              <motion.p
                style={{ clipPath: titleIn }}
                className="pointer-events-none absolute bottom-7 left-[var(--gutter)] right-[var(--gutter)] font-display text-h1 font-light lg:bottom-10"
              >
                {hero.second.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </motion.p>
            )}
          </div>
        </div>

        {/* How far the plan has run: a hairline that fills with the scroll, and the state under it. Shown by the stylesheet, and only where the scene runs. */}
        <div aria-hidden="true" className="hero-plan enter-fade absolute bottom-7 right-[var(--gutter)] w-[17rem] lg:bottom-10" style={{ "--enter-delay": "1250ms" }}>
          <div className="relative h-px bg-white/35">
            <motion.span className="hero-progress absolute -top-px left-0 block h-[3px] w-full bg-signal" style={{ scaleX: still ? 0 : planRun }} />
          </div>
          <p className="mt-3 text-body-s text-white/85">{still ? hero.states[0] : hero.states[stage]}</p>
        </div>

        <RiseVeil progress={letGo} />
      </div>
    </section>
  );
}
