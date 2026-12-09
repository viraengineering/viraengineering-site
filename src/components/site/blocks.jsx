import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { industriesPage, sectors } from "@/content/industries";
import { confirmNote, draft } from "@/content/site";
import { Drawing } from "./Drawing";
import { PauseGlyph, PlayGlyph } from "./Film";
import { useStill } from "./still";
import { ARRIVE, HeadRow, Section, SectionHead, Stroke, cx } from "./ui";

// Blocks shared by more than one page.

/**
 * A row that opens to show more: a native disclosure, so it works without scripts; with them,
 * its height glides open and shut. `summary` is the line that stays; `open` opens it at first.
 * Rows sit one under another with a hairline over each (put them in a list with a rule under it).
 *
 * A row laid out on the page grid passes `summaryClassName` for its own layout, and `summary` as a
 * function that receives the open and close mark, to place it on the line of its title.
 */
export function Disclosure({ summary, open: initial = false, id, className = "", summaryClassName, children }) {
  const details = useRef(null);
  const panel = useRef(null);
  const running = useRef(null);
  const still = useStill();
  const [expanded, setExpanded] = useState(initial);

  const onClick = (event) => {
    const el = details.current;
    const body = panel.current;
    if (!el || !body || still || typeof body.animate !== "function") return;
    event.preventDefault();
    running.current?.cancel();
    const opening = !expanded;
    setExpanded(opening);
    if (opening) el.open = true;
    const full = `${body.scrollHeight}px`;
    const shut = { height: "0px", opacity: 0 };
    const wide = { height: full, opacity: 1 };
    const animation = body.animate(opening ? [shut, wide] : [wide, shut], { duration: opening ? 280 : 200, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    running.current = animation;
    animation.onfinish = () => {
      running.current = null;
      if (!opening) el.open = false;
    };
  };

  const mark = <span aria-hidden="true" className={cx("plus-mark", expanded && "is-open")} />;

  return (
    <details ref={details} id={id} open={initial} onToggle={(event) => !running.current && setExpanded(event.currentTarget.open)} className={cx("border-t border-navy/12", className)}>
      <summary onClick={onClick} className={cx("text-navy", summaryClassName ?? "flex items-center justify-between gap-6 py-6")}>
        {typeof summary === "function" ? (
          summary(mark)
        ) : (
          <>
            {summary}
            {mark}
          </>
        )}
      </summary>
      <div ref={panel} className="overflow-hidden">
        {children}
      </div>
    </details>
  );
}

/** A plain list with a hairline over every row and the stroke of the mark as its bullet. */
export function PointList({ items, tone = "paper", className = "" }) {
  const navy = tone === "navy";
  return (
    <ul className={cx("border-b", navy ? "border-white/15" : "border-navy/12", className)}>
      {items.map((item) => (
        <li key={item} className={cx("flex items-baseline gap-4 border-t py-5 text-body-l", navy ? "border-white/15 text-white" : "border-navy/12 text-navy")}>
          <Stroke className="relative top-px" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * A list in ruled cells: two, three or four across (two from 768 px; three from 1024 px, because
 * three paragraphs side by side on a tablet run to a dozen short lines each; four in two rows of two
 * from 640 px). By default each cell is a title and a paragraph; pass a function as `children` to
 * draw the cell yourself.
 * Used wherever the items are parallel, so they carry no numbers. `list="ol"`
 * when their order means something.
 *
 * Every cell's content is the same width, so drawings at the top of the cells
 * come out the same height and the titles under them line up. A cell between
 * two others is padded on both sides, one at the edge of the frame on one side
 * only, so the inner columns are wider by one padding (the calc() tracks). The
 * padding after a rule gives up the rule's pixel.
 *
 * `list="dl"` with `item="div"` sets labelled facts (a `dt` and a `dd` in each cell).
 */
export function CellGrid({ items, columns = 3, tone = "paper", as: Tag = "h3", list: List = "ul", item: Item = "li", className = "", children }) {
  const navy = tone === "navy";
  const edge = navy ? "border-white/20" : "border-navy/12";
  const layout = {
    2: "md:grid-cols-2",
    3: "lg:grid-cols-[minmax(0,1fr)_calc((100%_-_112px)_/_3_+_56px)_minmax(0,1fr)]",
    4: "sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_calc((100%_-_144px)_/_4_+_48px)_calc((100%_-_144px)_/_4_+_48px)_minmax(0,1fr)]",
  }[columns];
  const cell = {
    2: "md:odd:pr-7 md:even:border-l md:even:pl-[calc(1.75rem_-_1px)]",
    3: "lg:border-l lg:pl-[calc(1.75rem_-_1px)] lg:pr-7 lg:[&:nth-child(3n+1)]:border-l-0 lg:[&:nth-child(3n+1)]:pl-0 lg:[&:nth-child(3n)]:pr-0",
    4: "sm:max-lg:odd:pr-6 sm:max-lg:even:border-l sm:max-lg:even:pl-[calc(1.5rem_-_1px)] lg:border-l lg:pl-[calc(1.5rem_-_1px)] lg:pr-6 lg:[&:nth-child(4n+1)]:border-l-0 lg:[&:nth-child(4n+1)]:pl-0 lg:[&:nth-child(4n)]:pr-0",
  }[columns];
  return (
    <List className={cx("grid border-b", edge, layout, className)}>
      {items.map((item, i) => (
        <Item key={item.title ?? item.name ?? item.label} className={cx("border-t py-7 lg:py-9", edge, cell)}>
          {children ? (
            children(item, i)
          ) : (
            <>
              <Tag className={cx("font-display", columns === 4 ? "text-h5 font-normal" : "text-h4 font-light")}>{item.title}</Tag>
              <p className={cx("mt-3 max-w-[30rem] whitespace-pre-line text-body", navy ? "text-white/80" : "text-slate")}>{item.body}</p>
            </>
          )}
        </Item>
      ))}
    </List>
  );
}

/**
 * A headline that stays in view on the left while what it introduces scrolls
 * past on the right. `aside` sits under the headline (a link, usually).
 */
export function Split({ titleId, lines, lede, aside, children }) {
  return (
    <div className="grid-12 mt-10 gap-y-10 lg:mt-14">
      <div className="col-span-12 self-start lg:sticky lg:top-[calc(var(--header-h)+2.5rem)] lg:col-span-5">
        <SectionHead id={titleId} lines={lines} lede={lede} />
        {aside}
      </div>
      <div className="col-span-12 lg:col-span-6 lg:col-start-7">{children}</div>
    </div>
  );
}

/**
 * Titled paragraphs, one under another, with a hairline over each. `as` is the tag of the titles.
 * An item marked `confirm` carries a note while `draft` is set, and is left out otherwise.
 */
export function TitledList({ items, as: Tag = "h3", className = "" }) {
  const shown = draft ? items : items.filter((item) => !item.confirm);
  return (
    <ul className={cx("border-b border-navy/12", className)}>
      {shown.map((item) => (
        <li key={item.title} className="border-t border-navy/12 py-7 lg:py-9">
          <Tag className="font-display text-h4 font-light text-navy">{item.title}</Tag>
          <p className="mt-3 max-w-[36rem] text-body text-slate">{item.body}</p>
          {draft && item.confirm && <p className="mt-3 text-note text-meta">{confirmNote}</p>}
        </li>
      ))}
    </ul>
  );
}

/** The link of a sector: it covers its whole row or cell, and its name stays the sector's. */
function SectorLink({ sector, children }) {
  return (
    <Link to="/industries" hash={sector.id} hashScrollIntoView={ARRIVE} className="after:absolute after:inset-0 after:content-['']">
      {children}
    </Link>
  );
}

/**
 * The four sectors on the home page: one row each, the sector, its line and
 * a small plant drawing. The row opens the sector's entry on /industries. The section's heading is
 * the small line under its rule.
 */
export function SectorRows({ id = "sectors" }) {
  const { band } = industriesPage;
  return (
    <Section id={id} label={band.title} labelAs="h2" labelId={`${id}-title`} aria-labelledby={`${id}-title`}>
      <ul className="mt-10 border-b border-navy/12 lg:mt-14">
        {sectors.map((sector) => (
          <li
            key={sector.id}
            className="group/sector relative grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-x-5 gap-y-3 border-t border-navy/12 py-7 lg:grid-cols-12 lg:py-8"
          >
            <h3 className="font-display text-h2 font-light lg:col-span-5">
              <SectorLink sector={sector}>
                <span className="link-line">{sector.name}</span>
              </SectorLink>
            </h3>
            <p className="col-span-2 max-w-[32rem] text-body-l text-slate lg:col-span-5 lg:col-start-6 lg:row-start-1">{sector.line}</p>
            <Drawing name={sector.drawing} decorative className="col-start-2 row-start-1 w-full lg:col-span-2 lg:col-start-11 lg:max-w-[10rem] lg:justify-self-end" />
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * The platforms the engineers are certified in (`certified` in company.js) as a carousel of their logos (the services page): a belt
 * that drifts left between two rules, the set twice so the loop has no seam (the copy is hidden from
 * screen readers). It stops under the pointer and with focus, and a square at its end stops and starts
 * it; a visitor who asked for less motion gets the logos still, wrapped, without the copy.
 */
export function CertifiedLogos({ certified, className = "" }) {
  const [paused, setPaused] = useState(false);
  const row = (copy) => (
    <ul aria-hidden={copy || undefined} className={cx("logo-row flex items-center gap-x-16 pr-16 lg:gap-x-24 lg:pr-24", copy && "logo-copy")}>
      {certified.logos.map((logo) => (
        <li key={logo.name} className="flex shrink-0 items-center">
          <img
            src={`/logos/${logo.file}.svg`}
            alt={copy ? "" : logo.name}
            width={Math.round(logo.w)}
            height={Math.round(logo.h)}
            decoding="async"
            style={{ height: `${logo.size}rem`, width: "auto" }}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={className}>
      <div className="flex items-center border-y border-navy/12 py-6" data-paused={paused || undefined}>
        <div className="logo-belt min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] motion-reduce:[mask-image:none]">
          <div className="logo-track flex w-max">
            {row(false)}
            {row(true)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play the logos" : "Pause the logos"}
          className="ml-4 grid size-10 shrink-0 place-items-center border border-navy/15 text-navy transition-colors duration-normal ease-entrance hover:border-signal hover:bg-signal motion-reduce:hidden"
        >
          {paused ? <PlayGlyph /> : <PauseGlyph />}
        </button>
      </div>
    </div>
  );
}
