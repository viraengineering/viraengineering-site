import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { filmPage } from "@/content/films";
import media from "@/content/media.json";
import { PauseGlyph, PlayGlyph, fetchFilm, pick } from "./Film";
import { RiseVeil } from "./modules";
import { useStill } from "./still";
import { Arrow, Button, Course, cx } from "./ui";

/**
 * The cover of an interior page: one photograph edge to edge, the headline
 * over it, and a strip of square tiles along the bottom that works as the
 * index of the page.
 *
 * The tiles sit on the module grid (4, 8 or 12 columns), the same grid the
 * rising squares use, so when the page scrolls the photograph dissolves into
 * the page from the tiles upwards.
 *
 * On load everything arrives in order, from the stylesheet alone: the
 * photograph fades in over its placeholder and settles, the page name, the
 * headline, the lede, then the tiles one by one.
 *
 * Reduced motion, or no scripts: a still photograph. Nothing else changes.
 */

const SIZES = "(min-aspect-ratio: 3/2) 100vw, 151vh";
const srcSetOf = (m) => m.sizes.map((s) => `${s.src} ${s.w}w`).join(", ");
/** Scroll-linked values follow the wheel through a soft spring, so a notched mouse wheel does not step. */
export const SCROLL_SPRING = { stiffness: 170, damping: 32, mass: 0.35 };

/** Preload for a cover photograph. Spread it into the `links` of the route's head(). */
export function coverPreload(name) {
  const m = media[name];
  if (!m) return [];
  return [{ rel: "preload", as: "image", imageSrcSet: srcSetOf(m), imageSizes: SIZES, fetchPriority: "high" }];
}

/**
 * index: [{ id, label }] sections of the page, shown as tiles. Keep labels to one short word.
 * focus / focusSmall: object-position of the photograph on wide and on narrow screens.
 * dim: darkens a bright photograph a little more, for the text.
 * ledeSize: classes for the size of the lede, in place of text-body-l.
 * actions: [{ to, hash, label }] under the headline, the first a white button and the second an outline one.
 * film: an animation (content/films.js) played over the picture, which is then its
 *   still (`image` "film-<name>").
 */
export function PageHero({ label, lines, lede, ledeSize = "text-body-l", image, alt = "", focus = "50% 50%", focusSmall, dim = false, index = [], actions = [], veil = "#ffffff", note, film }) {
  const ref = useRef(null);
  const still = useStill();
  const m = media[image];
  const { video, playing, started, toggle } = useCoverFilm(film, still);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const smooth = useSpring(scrollYProgress, SCROLL_SPRING);
  const scale = useTransform(smooth, [0, 1], [1, 1.08]);
  const y = useTransform(smooth, [0, 1], ["0%", "10%"]);
  // The squares wait for the first few pixels of scroll, so a nudge does not start them.
  const rising = useTransform(scrollYProgress, [0.1, 1], [0, 1]);

  return (
    <section ref={ref} data-header-theme="photo" className="page-hero relative flex w-full flex-col justify-end overflow-hidden bg-navy-night text-white">
      {m && (
        <motion.div className="absolute inset-0 bg-cover" style={{ backgroundColor: m.color, backgroundImage: `url(${m.lqip})`, ...(still ? null : { scale, y }) }}>
          <img
            data-fade=""
            suppressHydrationWarning
            src={m.sizes[Math.min(1, m.sizes.length - 1)].src}
            srcSet={srcSetOf(m)}
            sizes={SIZES}
            alt={alt}
            width={m.w}
            height={m.h}
            fetchPriority="high"
            decoding="async"
            className="page-hero-photo settle absolute inset-0 h-full w-full object-cover"
            style={{ "--focus": focus, "--focus-small": focusSmall ?? focus }}
          />
          {film && (
            <video
              ref={video}
              muted
              loop
              playsInline
              preload="none"
              aria-hidden="true"
              tabIndex={-1}
              className={cx("page-hero-photo absolute inset-0 h-full w-full object-cover transition-opacity duration-normal ease-entrance", started ? "opacity-100" : "opacity-0")}
              style={{ "--focus": focus, "--focus-small": focusSmall ?? focus }}
            />
          )}
        </motion.div>
      )}

      {/* Legibility shades: under the headline, behind the left column, behind the lede. */}
      {dim && <div aria-hidden="true" className="absolute inset-0 bg-navy-night/30" />}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[80%] bg-gradient-to-b from-navy-night/0 via-navy-night/60 to-navy-night/95 lg:h-[70%] lg:via-navy-night/45 lg:to-navy-night/90" />
      <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[60%] bg-gradient-to-r from-navy-night/55 to-navy-night/0 lg:block" />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 hidden h-[64%] w-[54%] bg-[radial-gradient(ellipse_at_100%_100%,rgba(4,20,35,0.8)_0%,rgba(4,20,35,0.52)_40%,rgba(4,20,35,0)_72%)] lg:block"
      />

      {/* An optional note on the photograph. It keeps a soft shade of its own, one more
          legibility shade, because the top corner of some photographs is a lit screen or a sky. */}
      {note && (
        <p
          className="enter-fade absolute isolate right-[var(--gutter)] top-[calc(var(--header-h)+1rem)] text-note text-white/75 before:absolute before:-inset-x-8 before:-inset-y-3 before:-z-10 before:bg-[radial-gradient(closest-side,rgba(4,20,35,0.78)_45%,rgba(4,20,35,0))] before:content-['']"
          style={{ "--enter-delay": "900ms" }}
        >
          {note}
        </p>
      )}

      <div className="wrap relative pb-7 pt-[calc(var(--header-h)+4.5rem)] lg:pb-10">
        {/* On wide screens the lede stands on the right, level with the foot of the headline and clear of the tiles; the actions go under the headline. */}
        <div className="grid-12 relative isolate items-end gap-y-6">
          {/* On a phone the words cover most of the photograph, and what lies behind the label depends
              on the height of the screen. This shade travels with the words: it starts a little above
              the label and holds under every line, whatever the screen. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-[var(--gutter)] -top-20 bottom-0 -z-10 bg-gradient-to-b from-navy-night/0 via-navy-night/50 via-[5rem] to-navy-night/60 md:hidden"
          />
          <div className="col-span-12 lg:col-span-8 lg:row-start-1">
            {label && (
              <p className="enter-fade text-body-s font-medium text-white/85" style={{ "--enter-delay": "80ms" }}>
                {label}
              </p>
            )}
            <Course as="h1" immediate lines={lines} delay={200} className={cx("font-display text-display font-light", label && "mt-5 lg:mt-6")} />
          </div>
          <p
            className={cx(
              "enter col-span-12 max-w-[34rem] whitespace-pre-line text-white/85 lg:col-span-4 lg:col-start-9 lg:row-start-1",
              ledeSize,
              actions.length > 0 && "lg:row-span-2",
              index.length > 0 && "lg:mb-[calc(var(--tile)-1rem)]"
            )}
            style={{ "--enter-delay": "750ms" }}
          >
            {lede}
          </p>
          {actions.length > 0 && (
            <div className="enter col-span-12 mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 lg:col-span-8 lg:row-start-2 lg:mt-4" style={{ "--enter-delay": "880ms" }}>
              {actions.map((action, i) => (
                <Button key={action.label} to={action.to} hash={action.hash} variant={i === 0 ? "light" : "ghost"}>
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {index.length > 0 && (
        <nav aria-label="On this page" className="relative lg:absolute lg:inset-x-0 lg:bottom-0">
          <ol className="hero-tiles">
            {index.map((item, i) => (
              <li
                key={item.id}
                className="enter-fade"
                style={{ "--enter-delay": `${900 + i * 80}ms`, ...(i === 0 ? { gridColumnStart: `calc(var(--cols) - ${index.length} * var(--span) + 1)` } : null) }}
              >
                <a
                  href={`#${item.id}`}
                  data-held
                  style={{ "--focus-ring": "#0b2842" }}
                  className={cx(
                    "group/tile flex h-full flex-col justify-between bg-white p-2.5 text-navy transition-colors duration-normal ease-entrance hover:bg-signal focus-visible:-outline-offset-4 sm:p-3 xl:p-3.5",
                    i > 0 && "border-l border-navy/12"
                  )}
                >
                  <Arrow dir="down" className="size-3.5 self-end text-navy/50 transition-[transform,color] duration-normal ease-entrance group-hover/tile:translate-y-0.5 group-hover/tile:text-navy" />
                  <span className="hero-tile-label font-medium leading-[1.15]">{item.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* The film's pause square, once it has started: under the header, clear of the words. */}
      {started && (
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? filmPage.pause : filmPage.play}
          className="absolute right-[var(--gutter)] top-[calc(var(--header-h)+1rem)] grid size-11 place-items-center bg-navy-night text-white transition-colors duration-normal ease-entrance [@media(hover:hover)]:hover:bg-signal [@media(hover:hover)]:hover:text-navy"
        >
          {playing ? <PauseGlyph /> : <PlayGlyph />}
        </button>
      )}

      <RiseVeil progress={rising} color={veil} />
    </section>
  );
}

/**
 * A film behind a cover: fetched whole and played from memory, as every film of the site (Film.jsx),
 * muted and looping. It starts by itself, so it has a pause square; it waits off screen; and it does
 * not start at all for a visitor who asked for less motion or to save data: the still stays.
 */
function useCoverFilm(name, still) {
  const video = useRef(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const v = video.current;
    const files = media[`film-${name}`]?.video;
    // Asked of the browser here as well: while the page hydrates, `still` answers "no" as the server did.
    const less = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!v || !files || less || navigator.connection?.saveData) return;
    const controller = new AbortController();
    let onScreen = true;
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!v.src) return;
      if (!onScreen) v.pause();
      else if (wanted.current) v.play().catch(() => {});
    });
    io.observe(v);
    const onPlaying = () => {
      setStarted(true);
      setPlaying(true);
    };
    const onPause = () => setPlaying(false);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("pause", onPause);
    (async () => {
      try {
        const source = pick(files, v.clientWidth, v);
        if (!source) return;
        v.src = await fetchFilm(source, () => {}, controller.signal);
        if (onScreen) await v.play();
      } catch {
        // Not fetched, or the browser will not start it by itself: the still stays.
      }
    })();
    return () => {
      controller.abort();
      io.disconnect();
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("pause", onPause);
      v.pause();
    };
  }, [name, still]);

  function toggle() {
    const v = video.current;
    wanted.current = v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return { video, playing, started, toggle };
}
