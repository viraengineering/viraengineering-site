import { Drawing } from "./Drawing";
import { Button, Course, SectionBar, cx } from "./ui";

/**
 * The cover of a page about software, or about words: a sheet of type and, beside it, a plotted
 * line drawing or, on the pages of a product or a module, its screenshot (`aside`). Pages about
 * plant open on a photograph instead (PageHero).
 *
 *   tone     "paper" (white) or "navy" (a band)
 *   label    the page, on the section bar
 *   name     the smaller line inside the h1, over the phrase: the product or the module. Amber on a
 *            navy band
 *            `nameSize` "h4" under a large phrase, "h3" over a long one (a product over its tagline)
 *   lines    the designed lines of the phrase, uncovered by the course line
 *   size     "display" for a short phrase, "h1" or "h2" for a longer one
 *   actions  [{ to, label }]: the first is the primary button, the second an outline one
 *   drawing  a name in art/ or drawings.js; `balloons` asks for its numbers
 *   caption  an optional note under the drawing
 *   aside    what stands beside the words in place of a drawing: a screenshot, wider than a drawing
 *
 * It arrives in the order of PageHero, from the stylesheet: the bar, the name, the course line,
 * the lede, the actions. The drawing is plotted as it comes on screen. Its height follows its content.
 */
export function SheetHero({
  tone = "paper",
  label,
  name,
  nameSize = "h4",
  lines,
  size = "display",
  lede,
  actions = [],
  drawing,
  balloons = false,
  drawingTitle,
  caption,
  aside,
  id = "page-title",
  className = "",
}) {
  const navy = tone === "navy";

  const heading = (
    <Course
      as="h1"
      id={id}
      immediate
      lines={lines}
      delay={name ? 320 : 200}
      lead={
        name ? (
          <span className={cx("enter-fade mb-4 block font-display font-normal lg:mb-5", nameSize === "h3" ? "text-h3" : "text-h4", navy && "text-signal")} style={{ "--enter-delay": "160ms" }}>
            {name}
          </span>
        ) : undefined
      }
      className={cx("font-display font-light", { display: "text-display", h1: "text-h1", h2: "text-h2" }[size])}
    />
  );

  const intro = lede && (
    <p className={cx("enter max-w-[34rem] text-body-l", navy ? "text-white/80" : "text-slate")} style={{ "--enter-delay": "750ms" }}>
      {lede}
    </p>
  );

  const buttons = actions.length > 0 && (
    <div className="enter flex flex-wrap items-center gap-x-4 gap-y-3" style={{ "--enter-delay": "880ms" }}>
      {actions.map((action, i) => (
        <Button key={action.to} to={action.to} variant={i === 0 ? (navy ? "light" : "navy") : navy ? "ghost" : "line"}>
          {action.label}
        </Button>
      ))}
    </div>
  );

  return (
    <section
      data-tone={tone}
      data-header-theme={navy ? "dark" : "light"}
      aria-labelledby={id}
      className={cx("section pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+4rem)]", navy ? "bg-navy text-white" : "bg-white text-navy", className)}
    >
      <div className="wrap">
        <SectionBar label={label} immediate />

        {aside ? (
          // With a screenshot: the words on the left, the screenshot on the right, wider than a drawing.
          <div className="grid-12 mt-10 gap-y-12 lg:mt-14 lg:items-center">
            <div className="col-span-12 lg:col-span-7">
              {heading}
              {intro && <div className="mt-6 lg:mt-8">{intro}</div>}
              {buttons && <div className="mt-9">{buttons}</div>}
            </div>
            <div className="enter col-span-12 md:col-span-10 lg:col-span-5 lg:col-start-8" style={{ "--enter-delay": "880ms" }}>
              {aside}
            </div>
          </div>
        ) : drawing ? (
          // With a drawing: the words on the left, the drawing on the right; on phones the drawing follows the words.
          <div className="grid-12 mt-10 gap-y-12 lg:mt-14 lg:items-center">
            <div className="col-span-12 lg:col-span-7">
              {heading}
              {intro && <div className="mt-6 lg:mt-8">{intro}</div>}
              {buttons && <div className="mt-9">{buttons}</div>}
            </div>
            <div className="col-span-12 md:col-span-10 md:col-start-2 lg:col-span-4 lg:col-start-9">
              <div className="mx-auto w-full max-w-[34rem]">
                <figure>
                  <Drawing name={drawing} balloons={balloons} tone={tone} title={drawingTitle} />
                  {caption && <figcaption className={cx("mt-2.5 text-right text-note", navy ? "text-white/65" : "text-meta")}>{caption}</figcaption>}
                </figure>
              </div>
            </div>
          </div>
        ) : (
          // Without one: the headline on the left, the lede on the right on its last line, the actions under the headline.
          <div className="grid-12 mt-10 gap-y-6 lg:mt-14">
            <div className="col-span-12 lg:col-span-8 lg:row-start-1">{heading}</div>
            {intro && <div className="col-span-12 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:self-end">{intro}</div>}
            {buttons && <div className="col-span-12 mt-3 lg:col-span-8 lg:row-start-2 lg:mt-6">{buttons}</div>}
          </div>
        )}
      </div>
    </section>
  );
}
