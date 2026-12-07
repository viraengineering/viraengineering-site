import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import media from "@/content/media.json";

// Shared building blocks.

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/** Flips from "wait" to "play" once, when the element scrolls into view. */
export function useReveal({ margin = "0px 0px -10% 0px", threshold = 0.15 } = {}) {
  const ref = useRef(null);
  const [state, setState] = useState("wait");
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setState("play");
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setState("play");
      },
      { rootMargin: margin, threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin, threshold]);
  return [ref, state];
}

/** Groups the designed lines of a headline into sentences: a line that ends in . ? or ! closes one. */
function sentences(lines) {
  const groups = [[]];
  lines.forEach((line, i) => {
    groups[groups.length - 1].push({ line, i });
    if (i < lines.length - 1 && typeof line === "string" && /[.?!]$/.test(line)) groups.push([]);
  });
  return groups;
}

/**
 * The course line: a headline uncovered left to right behind a 2px amber line
 * that leans like the strokes of the Vira mark.
 * `lines` breaks where the design does; `children` wraps freely as one block.
 * `immediate` plays on load (no scroll trigger), for the top of a page.
 *
 * On phones the designed breaks would leave orphans, so the lines of each
 * sentence flow together, balanced, and the whole headline is uncovered in one
 * pass (`.course-lines` in index.css). A new sentence still starts a new line.
 *
 * `lead` is a smaller line set inside the heading, above the course: the name of
 * a product or a module over its phrase. It is part of the heading, not a label beside it.
 */
export function Course({ as: Tag = "h2", lines, children, className = "", delay = 0, gap = 450, immediate = false, id, lead }) {
  const [ref, seen] = useReveal();
  const state = immediate ? "play" : seen;
  const line = (content, i) => (
    <span className="course" data-course={state} style={{ "--course-delay": `${delay + i * gap}ms` }}>
      {content}
    </span>
  );
  if (!lines) {
    return (
      <Tag ref={ref} id={id} className={className}>
        {lead}
        {lead && " "}
        {line(children, 0)}
      </Tag>
    );
  }
  return (
    <Tag ref={ref} id={id} className={cx("course-lines", className)} data-course={state} style={{ "--course-delay": `${delay}ms` }}>
      {lead}
      {lead && " "}
      {/* The phone wipe clips this wrapper, never the heading itself: the heading is what we watch for coming on screen. */}
      <span className="course-flow">
        {sentences(lines).map((group) => (
          <span key={group[0].i} className="course-sentence">
            {group.map((item, j) => (
              <Fragment key={item.i}>
                {j > 0 && " "}
                {line(item.line, item.i)}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}

/** A block rises a little and fades in, once, as one unit. Headlines use the course line instead. */
export function Rise({ as: Tag = "div", className = "", delay = 0, immediate = false, children, ...rest }) {
  const [ref, seen] = useReveal();
  const state = immediate ? "play" : seen;
  return (
    <Tag ref={ref} className={cx("rise", className)} data-rise={state} style={{ "--rise-delay": `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** The one marker of the site: a short amber stroke leaning like the strokes of the mark. */
export function Stroke({ className = "" }) {
  return <span aria-hidden="true" className={cx("stroke-mark", className)} />;
}

const TURN = { right: "", down: "rotate-90", up: "-rotate-90", out: "-rotate-45", left: "rotate-180" };

/** Arrow drawn with square ends and a sharp point, like the rest of the site. */
export function Arrow({ className = "", dir = "right" }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" focusable="false" className={cx("shrink-0", TURN[dir], className)}>
      <path d="M2.75 8h9.5M8.25 3.25 13 8l-4.75 4.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" strokeMiterlimit="10" />
    </svg>
  );
}

/**
 * The section bar: a rule across the page frame. A section whose heading already names it has the
 * rule alone; a cover names its page under the rule. The rule draws in from the left when it comes
 * on screen.
 */
export function SectionBar({ label, as: Tag = "p", id, immediate = false, className = "" }) {
  const [ref, seen] = useReveal({ margin: "0px 0px -6% 0px", threshold: 0.5 });
  return (
    <div ref={ref} className={cx("section-bar", className)} data-bar={immediate ? "play" : seen}>
      {label && (
        <Tag id={id} className={cx("font-medium", Tag === "p" ? "text-body-s" : "text-body-l")}>
          {label}
        </Tag>
      )}
    </div>
  );
}

/**
 * A section of a page. `tone` is "paper" (white) or "navy" (a band).
 * It declares the header theme, sets the rhythm between sections (index.css)
 * and opens with its rule (`rule`), which carries a `label` only where no heading names the section.
 * On the home page the label is the heading itself (`labelAs` "h2", `labelId`), small, over large rows.
 */
export function Section({ id, tone = "paper", label, labelAs, labelId, rule = Boolean(label), className = "", wrapClassName = "", children, ...rest }) {
  const navy = tone === "navy";
  return (
    <section id={id} data-tone={tone} data-header-theme={navy ? "dark" : "light"} className={cx("section", navy ? "bg-navy text-white" : "bg-white text-navy", className)} {...rest}>
      <div className={cx("wrap", wrapClassName)}>
        {rule && <SectionBar label={label} as={labelAs} id={labelId} />}
        {children}
      </div>
    </section>
  );
}

/** Headline with the course line and an optional lede under it. */
export function SectionHead({ title, lines, lede, tone = "paper", className = "", titleClassName = "", as = "h2", id }) {
  const navy = tone === "navy";
  return (
    <div className={className}>
      <Course as={as} id={id} lines={lines} className={cx("font-display text-h2 font-light", titleClassName)}>
        {title}
      </Course>
      {lede && <p className={cx("mt-6 max-w-[40rem] text-body-l", navy ? "text-white/75" : "text-slate")}>{lede}</p>}
    </div>
  );
}

/**
 * The usual opening of a section: the headline on the left, a short
 * introduction on the right. The headline always starts at the top, so every
 * section opens at the same distance from its bar; the introduction sits on
 * the last line of the headline, and runs on below it when it is longer.
 * `size` "h3" sets a long headline a step smaller (designed lines of about forty characters): it
 * takes nine columns up to 1280 px, where such a line needs them, and eight from there, the
 * introduction the rest.
 */
export function HeadRow({ title, lines, id, tone = "paper", wide = false, size = "h2", className = "", children }) {
  const navy = tone === "navy";
  const long = size === "h3";
  return (
    <div className={cx("grid-12 mt-10 items-start gap-y-6 lg:mt-14", className)}>
      <Course
        as="h2"
        id={id}
        lines={lines}
        className={cx("col-span-12 font-display font-light", long ? "text-h3 lg:col-span-9 xl:col-span-8" : wide ? "text-h2 lg:col-span-8" : "text-h2 lg:col-span-7")}
      >
        {title}
      </Course>
      {children && (
        <p
          className={cx(
            "col-span-12 max-w-[34rem] text-body-l lg:self-end",
            long ? "lg:col-span-3 xl:col-span-4" : "lg:col-span-4",
            !wide && !long && "lg:col-start-9",
            navy ? "text-white/75" : "text-slate"
          )}
        >
          {children}
        </p>
      )}
    </div>
  );
}

/**
 * A link to a place on another page arrives there at once. Left to the
 * stylesheet, which scrolls smoothly, the new page would be seen running to
 * that place while it fades in.
 */
export const ARRIVE = { behavior: "instant" };

const BUTTON =
  "group/btn relative inline-flex shrink-0 items-center justify-between whitespace-nowrap font-medium transition-[color,background-color,border-color,opacity] duration-normal ease-entrance disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";
const BUTTON_SIZE = {
  md: "h-[3.25rem] gap-7 pl-5 pr-[1.125rem] text-body",
  sm: "h-11 gap-5 pl-4 pr-3.5 text-body-s",
};
const BUTTON_VARIANT = {
  // Navy, for white sections.
  navy: "bg-navy text-white hover:bg-signal hover:text-navy",
  // White, for photographs and navy sections.
  light: "bg-white text-navy hover:bg-signal",
  // The accent itself, for the one moment that asks for a decision: running the response plan in the tunnel demo.
  signal: "bg-signal text-navy hover:bg-white",
  // Outline, the second action on navy and on photographs.
  ghost: "border border-white/40 text-white hover:border-white hover:bg-white hover:text-navy",
  // Outline, the second action on white.
  line: "border border-navy/30 text-navy hover:border-navy hover:bg-navy hover:text-white",
};
/** The look of a Button, for a face drawn inside a larger control: the play face of a film, whose whole frame is the button. */
export const buttonClass = (variant = "navy", size = "md") => cx(BUTTON, BUTTON_SIZE[size], BUTTON_VARIANT[variant]);

const NUDGE = {
  right: "group-hover/btn:translate-x-1",
  down: "group-hover/btn:translate-y-0.5",
  up: "group-hover/btn:-translate-y-0.5",
  out: "group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5",
};

/** A rectangle with its label on the left and an arrow on the right. Hover fills it with the accent and nudges the arrow. */
export function Button({ children, variant = "navy", size = "md", arrow = "right", to, hash, href, type = "button", className = "", ...rest }) {
  const classes = cx(BUTTON, BUTTON_SIZE[size], BUTTON_VARIANT[variant], className);
  const content = (
    <>
      <span>{children}</span>
      {arrow && <Arrow dir={arrow} className={cx("transition-transform duration-normal ease-entrance", NUDGE[arrow])} />}
    </>
  );
  if (to) {
    return (
      <Link to={to} hash={hash} hashScrollIntoView={hash ? ARRIVE : undefined} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}

const LINK_NUDGE = {
  right: "group-hover/link:translate-x-1",
  down: "group-hover/link:translate-y-0.5",
  up: "group-hover/link:-translate-y-0.5",
  out: "group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5",
};

/**
 * Text link: a hairline under it that is always there, a full line that draws over it on hover, and an arrow.
 * The words are set inline (index.css, .link-flow), so a label that runs onto a second line on a phone keeps
 * the hairline under its words, and the arrow stays with the last word: a word joiner, then no wrap.
 */
export function TextLink({ children, to, hash, href, tone = "paper", dir = "right", className = "", ...rest }) {
  const classes = cx("group/link inline-flex py-1 text-body font-medium", tone === "navy" ? "text-white" : "text-navy", className);
  // The padding under the words keeps the height a one-line label had when the line was drawn on a block.
  const content = (
    <span className="pb-[0.1875rem]">
      <span className="link-line link-flow" data-tone={tone}>
        {children}
      </span>
      <span className="whitespace-nowrap">
        {"\u2060"}
        <Arrow dir={dir} className={cx("ml-2.5 inline-block align-middle transition-transform duration-normal ease-entrance", LINK_NUDGE[dir])} />
      </span>
    </span>
  );
  if (to) {
    return (
      <Link to={to} hash={hash} hashScrollIntoView={hash ? ARRIVE : undefined} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={classes} {...rest}>
      {content}
    </a>
  );
}

/**
 * Responsive photograph from the manifest in content/media.json.
 * The wrapper reserves the space and shows a tiny blurred placeholder; the
 * photograph fades in over it once it has loaded, so nothing pops or shifts.
 */
export function Picture({ name, alt = "", sizes = "100vw", className = "", imgClassName = "", priority = false, position }) {
  const m = media[name];
  if (!m) return null;
  const srcSet = m.sizes.map((s) => `${s.src} ${s.w}w`).join(", ");
  const fallback = m.sizes[Math.min(1, m.sizes.length - 1)].src;
  return (
    <span className={cx("relative block overflow-hidden bg-cover bg-center", className)} style={{ backgroundColor: m.color, backgroundImage: `url(${m.lqip})` }}>
      <img
        data-fade=""
        suppressHydrationWarning
        src={fallback}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        width={m.w}
        height={m.h}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : undefined}
        className={cx("absolute inset-0 h-full w-full object-cover", imgClassName)}
        style={position ? { objectPosition: position } : undefined}
      />
    </span>
  );
}

/** A photograph as a figure, with an optional note under it. */
export function Figure({ note, className = "", children }) {
  return (
    <figure className={className}>
      {children}
      {note && <figcaption className="mt-2.5 text-right text-note text-meta">{note}</figcaption>}
    </figure>
  );
}

/** A hairline. Rows are separated by these; sections by the heavier rule of their bar. */
export function Rule({ tone = "paper", className = "" }) {
  return <span aria-hidden="true" className={cx("block h-px w-full", tone === "navy" ? "bg-white/15" : "bg-navy/12", className)} />;
}
