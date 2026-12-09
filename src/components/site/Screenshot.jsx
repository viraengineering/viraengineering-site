import { useRef } from "react";
import media from "@/content/media.json";
import { Arrow, Picture, cx } from "./ui";

/**
 * A screenshot of the software, or, without an `image`, a placeholder for it.
 *
 * With `image` (a name in content/media.json, made with scripts/photo-media.js from a capture at
 * 1440 by 900, twice the pixels) it is the screen itself, in a hairline frame. Without it, a frame
 * of the screenshot's shape with a dashed rule, so it reads as a placeholder and never as a screen:
 * the name of the screen and what it should show.
 *
 *   shot  { screen, show, image?, alt? }: `screen` names the screen, `show` the state to capture,
 *         `alt` what the screenshot shows, for someone who cannot see it
 *   tone  "paper" or "navy" (a band)
 *   zoom  false where the screenshot sits inside a link (the module tiles): the link wins there
 *   laptop  the screen stands in a laptop, as a photograph of the product in use would show it
 *   step  where the screenshot is one of several (a project's pictures): { onStep(±1), at: "1 / 2" }.
 *         The enlarged picture then carries the previous and next buttons and the left and right
 *         arrow keys move it too. The owner keeps this component mounted
 *         while the shot changes, or the dialog would close.
 *
 * A screenshot is a button that shows it as large as the window allows: a
 * modal <dialog>, so Escape closes it and focus returns to the button. A click outside the picture
 * closes it too.
 */
export function Screenshot({ shot, tone = "paper", sizes = "(min-width: 1024px) 40vw, 100vw", zoom = true, laptop = false, step, className = "" }) {
  const dialog = useRef(null);
  if (!shot) return null;
  const navy = tone === "navy";
  if (shot.image) {
    const frame = cx("aspect-[16/10]", !laptop && "border", navy ? "border-white/20" : "border-navy/15");
    if (!zoom) return <Picture name={shot.image} alt={shot.alt} sizes={sizes} className={cx(frame, className)} />;
    const m = media[shot.image];
    const turn = "fixed top-1/2 grid size-11 -translate-y-1/2 place-items-center bg-navy-night text-white transition-colors duration-normal ease-entrance hover:bg-signal hover:text-navy";
    const screen = (
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`Enlarge the screenshot: ${shot.screen}`}
        className={cx("group/shot relative block w-full cursor-zoom-in text-left", className)}
      >
        <Picture key={shot.image} name={shot.image} alt={shot.alt} sizes={sizes} className={frame} />
        <span className="absolute bottom-0 right-0 grid size-10 place-items-center bg-navy-night text-white transition-colors duration-normal ease-entrance [@media(hover:hover)]:group-hover/shot:bg-signal [@media(hover:hover)]:group-hover/shot:text-navy">
          <Enlarge />
        </span>
      </button>
    );
    return (
      <>
        {laptop ? <Laptop>{screen}</Laptop> : screen}
        <dialog
          ref={dialog}
          aria-label={shot.screen}
          onClick={(e) => e.target === e.currentTarget && dialog.current.close()}
          onKeyDown={(e) => {
            if (!step) return;
            if (e.key === "ArrowLeft") step.onStep(-1);
            if (e.key === "ArrowRight") step.onStep(1);
          }}
          className="shot-dialog"
        >
          {m && (
            <img
              key={shot.image}
              src={m.sizes[0].src}
              srcSet={m.sizes.map((x) => `${x.src} ${x.w}w`).join(", ")}
              sizes="94vw"
              // Not fetched with the page: a closed dialog is not rendered, so a lazy image waits for it to open.
              loading="lazy"
              decoding="async"
              alt={shot.alt}
              width={m.w}
              height={m.h}
              className="block h-auto max-h-[calc(100dvh-6rem)] w-auto max-w-[94vw] border border-white/20"
            />
          )}
          <button
            type="button"
            onClick={() => dialog.current.close()}
            aria-label="Close"
            className="fixed right-4 top-4 grid size-11 place-items-center bg-navy-night text-white transition-colors duration-normal ease-entrance hover:bg-signal hover:text-navy"
          >
            <Close />
          </button>
          {step && (
            <>
              <button type="button" onClick={() => step.onStep(-1)} aria-label="Previous picture" className={cx(turn, "left-4")}>
                <Arrow dir="left" />
              </button>
              <button type="button" onClick={() => step.onStep(1)} aria-label="Next picture" className={cx(turn, "right-4")}>
                <Arrow />
              </button>
              <p className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-navy-night px-3 py-1.5 text-body-s text-white" aria-live="polite">
                <span className="tabular-nums">{step.at}</span> · {shot.screen}
              </p>
            </>
          )}
        </dialog>
      </>
    );
  }
  return (
    <div
      role="img"
      aria-label={`Screenshot to come: ${shot.screen}`}
      className={cx(
        "flex aspect-[16/10] flex-col justify-between border border-dashed p-5 lg:p-6",
        navy ? "border-white/35 bg-white/[0.04] text-white" : "border-navy/30 bg-mist text-navy",
        className
      )}
    >
      <p className={cx("text-note font-medium", navy ? "text-white/70" : "text-meta")}>Screenshot to come</p>
      <div>
        <p className="font-display text-h5 font-normal">{shot.screen}</p>
        {shot.show && <p className={cx("mt-1.5 max-w-[30rem] text-body-s", navy ? "text-white/75" : "text-slate")}>{shot.show}</p>}
      </div>
    </div>
  );
}

/** A laptop seen from the front (.laptop in index.css): the screen in the glass of the lid, the edge of the base under it. */
function Laptop({ children }) {
  return (
    <div className="laptop">
      <div className="laptop-lid">
        <div className="laptop-glass">
          <span className="laptop-camera" />
          <div className="laptop-screen">{children}</div>
        </div>
      </div>
      <div className="laptop-base" />
    </div>
  );
}

/** Four corners pointing out, drawn with square ends like the site's arrow. */
function Enlarge() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" focusable="false">
      <path d="M2.75 6.25v-3.5h3.5M9.75 2.75h3.5v3.5M13.25 9.75v3.5h-3.5M6.25 13.25h-3.5v-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

function Close() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}
