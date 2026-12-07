import { useEffect, useRef, useState } from "react";
import { filmPage, films } from "@/content/films";
import media from "@/content/media.json";
import { useStill } from "./still";
import { Arrow, HeadRow, Picture, Section, buttonClass, cx } from "./ui";

// An animation of Aplant at work (content/films.js): a still until the visitor plays it. With
// `autoPlay` it starts by itself when it comes on screen, muted, with the pause square in its corner.
//
// The video is fetched whole and played from memory. The host of the published site answers a request
// for part of a file with the whole file, and Safari plays nothing that it cannot request in parts; from
// memory every browser plays it, and the line along the foot of the frame shows how much has arrived.
// A film played once starts at once the next time, on this page or another.

const ready = new Map();

/** Fetches a video whole and hands back an address for it in memory. `bytes` is its size, for the progress line. */
export async function fetchFilm({ src, bytes, type }, onProgress, signal) {
  if (ready.has(src)) return ready.get(src);
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`${response.status} ${src}`);
  let blob;
  if (response.body?.getReader) {
    const total = bytes || Number(response.headers.get("content-length")) || 0;
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (total) onProgress(Math.min(1, received / total));
    }
    blob = new Blob(chunks, { type: type.split(";")[0] });
  } else {
    blob = await response.blob();
  }
  const url = URL.createObjectURL(blob);
  ready.set(src, url);
  return url;
}

/**
 * The file to play: H.264, which every current browser has, or the WebM where it is missing; and of those,
 * the smallest at least as wide as the frame in the screen's own pixels. Thin red lines lose colour in a
 * video, and less in the larger file, so a desktop gets the 1920 one.
 */
export function pick(files, width, el) {
  const playable = files.filter((f) => el.canPlayType(f.type) !== "");
  const h264 = playable.filter((f) => f.type.startsWith("video/mp4"));
  const set = (h264.length ? h264 : playable).sort((a, b) => a.w - b.w);
  if (set.length === 0) return null;
  const need = width * (window.devicePixelRatio || 1);
  return set.find((f) => f.w >= need) ?? set[set.length - 1];
}

// The frame spans the page frame: the width of `.wrap` less its gutters.
const SIZES = "(min-width: 90rem) 85rem, (min-width: 1025px) calc(100vw - 5rem), calc(100vw - 2.5rem)";

export function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" />
    </svg>
  );
}

export function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M4.5 2.75v10.5L13 8z" fill="currentColor" />
    </svg>
  );
}

/**
 * The frame of a film: its still, the video over it, and one button the size of the frame.
 * Before it plays, the button shows a white face, "Play the animation", on the still; while it loads, a line
 * along the foot of the frame fills with amber; once it plays, the face gives way to a small square in the
 * same corner, pause while it plays and play while it waits. It pauses when it leaves the screen and goes
 * on when it comes back. For a visitor who asked for less motion it plays once instead of looping.
 */
export function Film({ name, title, autoPlay = false, className = "" }) {
  const auto = useRef(false);
  const m = media[`film-${name}`];
  const still = useStill();
  const frame = useRef(null);
  const video = useRef(null);
  const abort = useRef(null);
  const onScreen = useRef(true);
  const wanted = useRef(false);
  const [state, setState] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [shown, setShown] = useState(false);

  // Pause off screen and go on when back; stop fetching if the page is left half way.
  useEffect(() => {
    const el = frame.current;
    const v = video.current;
    const controller = new AbortController();
    abort.current = controller;
    let io;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        ([entry]) => {
          onScreen.current = entry.intersectionRatio >= 0.2;
          if (!v.src) {
            // Autoplay: it starts by itself the first time it is on screen, unless less motion was asked for.
            // "picked": the visitor chose this film (the gallery), so it starts even for a visitor who asked
            // for less motion; it then plays once. Any other autoPlay waits for the visitor in that case.
            const asked = autoPlay === "picked" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (autoPlay && onScreen.current && !auto.current && asked) {
              auto.current = true;
              start();
            }
            return;
          }
          if (!onScreen.current) {
            if (!v.paused) v.pause();
          } else if (wanted.current && v.paused) {
            v.play().catch(() => {});
          }
        },
        { threshold: [0, 0.2, 0.5] }
      );
      io.observe(el);
    }
    return () => {
      controller.abort();
      io?.disconnect();
      if (!v.paused) v.pause();
    };
  }, []);

  useEffect(() => {
    video.current.loop = !still;
  }, [still]);

  async function start() {
    const v = video.current;
    setState("loading");
    setProgress(0);
    let url;
    try {
      const source = pick(m.video, frame.current.clientWidth, v);
      if (!source) throw new Error("no playable file");
      url = await fetchFilm(source, setProgress, abort.current?.signal);
    } catch (error) {
      if (error?.name !== "AbortError") setState("error");
      return;
    }
    if (v.src !== url) v.src = url;
    v.muted = true;
    v.loop = !still;
    wanted.current = true;
    // Scrolled away while it loaded: it starts when it comes back.
    if (!onScreen.current) {
      setState("paused");
      return;
    }
    try {
      await v.play();
    } catch (error) {
      // Refused to start without a fresh tap (a phone saving power), or stopped as it started: the next
      // tap plays it. A file the browser cannot play is an error.
      if (error?.name === "NotAllowedError") wanted.current = false;
      setState(error?.name === "NotAllowedError" || error?.name === "AbortError" ? "paused" : "error");
    }
  }

  function toggle() {
    const v = video.current;
    if (state === "loading") return;
    if (state === "idle" || state === "error") {
      start();
      return;
    }
    if (v.paused) {
      wanted.current = true;
      v.play().catch(() => setState("paused"));
    } else {
      wanted.current = false;
      v.pause();
    }
  }

  if (!m) return null;
  const face = state === "idle" || state === "loading" || state === "error";
  const label = { idle: filmPage.play, loading: filmPage.loading, error: filmPage.retry, playing: filmPage.pause, paused: filmPage.play }[state];

  return (
    <div ref={frame} className={cx("relative aspect-video", className)} style={{ backgroundColor: m.color }}>
      <Picture name={`film-${name}`} sizes={SIZES} className="h-full w-full" />
      <video
        ref={video}
        muted
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => {
          setShown(true);
          setState("playing");
        }}
        onPause={() => setState((s) => (s === "playing" ? "paused" : s))}
        onEnded={() => {
          wanted.current = false;
          setState("paused");
        }}
        className={cx("absolute inset-0 h-full w-full object-cover transition-opacity duration-normal ease-entrance", shown ? "opacity-100" : "opacity-0")}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${label}: ${title}`}
        aria-disabled={state === "loading" || undefined}
        className="group/film absolute inset-0 flex items-end p-4 text-left sm:p-6 lg:p-8"
      >
        {face ? (
          <span className={cx(buttonClass("light", "sm"), "group-hover/film:bg-signal md:h-[3.25rem] md:gap-7 md:pl-5 md:pr-[1.125rem] md:text-body", state === "loading" && "gap-0 md:gap-0")}>
            <span>{label}</span>
            {state !== "loading" && <Arrow className="transition-transform duration-normal ease-entrance group-hover/film:translate-x-1" />}
          </span>
        ) : (
          // Amber under a pointer only: a phone keeps the hover of a tap, and the square stays on screen while it plays.
          <span className="grid size-11 place-items-center bg-navy-night text-white transition-colors duration-normal ease-entrance [@media(hover:hover)]:group-hover/film:bg-signal [@media(hover:hover)]:group-hover/film:text-navy">
            {state === "playing" ? <PauseGlyph /> : <PlayGlyph />}
          </span>
        )}
      </button>
      {state === "loading" && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-signal transition-transform duration-fast ease-entrance" style={{ transform: `scaleX(${progress})` }} />
      )}
    </div>
  );
}

/**
 * "In use": a section for one film. Its title as the headline, what it shows beside it, then the
 * film and the note that says what it is. Module pages show it under their cover, the platform page after
 * the drawing of the architecture.
 */
export function FilmSection({ id = "in-use", name, autoPlay = false }) {
  const film = films[name];
  if (!film || !media[`film-${name}`]) return null;
  return (
    <Section id={id} rule aria-labelledby={`${id}-title`}>
      <HeadRow id={`${id}-title`} lines={film.title}>
        {film.text}
      </HeadRow>
      <figure className="mt-12 lg:mt-16">
        <Film name={name} title={film.title.join(" ")} autoPlay={autoPlay} />
        <figcaption className="mt-2.5 text-right text-note text-meta">{filmPage.note}</figcaption>
      </figure>
    </Section>
  );
}