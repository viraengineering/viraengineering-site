import { Link } from "@tanstack/react-router";
import { layers, layersFigure, observability, platform } from "@/content/aplant";
import { features } from "@/content/features";
import { confirmNote, draft } from "@/content/site";
import { CellGrid, Disclosure } from "./blocks";
import { Screenshot } from "./Screenshot";
import { cx } from "./ui";

// The parts of the Aplant pages: the modules as tiles, the architecture in its two forms, the
// protocol rows and the evidence pack.

// ---------------------------------------------------------------------------
// The architecture
// ---------------------------------------------------------------------------

/** The head of a rail, drawn the way it points (never turned, so its one-pixel stem stays on the pixel). */
function RailHead({ up }) {
  return (
    <svg viewBox="0 0 9 8" width="9" height="8" fill="none" aria-hidden="true" focusable="false" className="shrink-0">
      <path d={up ? "M4.5 1V8M1 4.5 4.5 1 8 4.5" : "M4.5 0V7M1 3.5 4.5 7 8 3.5"} stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** One rail: a line the height of the layers, its name set along it, and its head at the end it runs to. */
function Rail({ label, up = false }) {
  return (
    <div className="flex w-[21px] flex-col items-center">
      {up && <RailHead up />}
      <span className="w-px flex-1 bg-current" />
      {/* Data reads upwards, the way it travels; Commands reads downwards. */}
      <span className={cx("py-3 text-body-s font-medium leading-[21px] [writing-mode:vertical-rl]", up && "rotate-180")}>{label}</span>
      <span className="w-px flex-1 bg-current" />
      {!up && <RailHead />}
    </div>
  );
}

/** The two rails beside the layers: data rises from the field, commands go down to it. The text around the figure says the same. */
function Rails() {
  return (
    <div aria-hidden="true" className="flex gap-1.5 text-meta">
      <Rail label={layersFigure.up} up />
      <Rail label={layersFigure.down} />
    </div>
  );
}

/** The architecture in four rows, as the overview shows it: the platform is the navy row between the consoles and the drivers. */
export function LayerSummary({ caption }) {
  return (
    <figure>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 sm:gap-x-8">
        <Rails />
        <ol aria-label={layersFigure.list} className="pt-px">
          {layers.map((layer) => {
            const strong = layer.id === "platform";
            return (
              <li
                key={layer.id}
                className={cx(
                  "-mt-px grid gap-x-6 gap-y-1 border px-5 py-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline lg:px-7 lg:py-7",
                  strong ? "border-navy bg-navy text-white" : "border-navy/20"
                )}
              >
                <h3 className={cx("font-display", strong ? "text-h4 font-light" : "text-h5 font-normal")}>{layer.name}</h3>
                <p className={cx("text-body", strong ? "text-white/75" : "text-slate")}>{layer.summary}</p>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className="mt-2.5 text-right text-note text-meta">{caption}</figcaption>
    </figure>
  );
}

/** How the boxes of each layer sit across; a layer of one box spans the frame. */
const ACROSS = { consoles: "sm:grid-cols-2 lg:grid-cols-4", drivers: "sm:grid-cols-2 lg:grid-cols-3" };

/** A box of the architecture: its name and what it does. The boxes of one layer share their rules. */
function LayerBox({ box, strong = false }) {
  return (
    <div className={cx("-ml-px -mt-px border p-4 lg:p-5", strong ? "border-navy bg-navy text-white" : "border-navy/20")}>
      <dt className={strong ? "font-display text-h4 font-light" : "text-body font-medium text-navy"}>{box.name}</dt>
      <dd className={cx("mt-1.5 max-w-[34rem] text-body-s", strong ? "text-white/75" : "text-slate")}>{box.body}</dd>
    </div>
  );
}

/**
 * The architecture in full, as the platform page draws it: the layers from the consoles down to the
 * field, the rails beside them, and the observability column alongside from 1280 px (under them
 * before). Every box is text, so the figure needs no key.
 */
export function Layers({ caption }) {
  return (
    <figure className="mt-12 lg:mt-16">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-10 sm:gap-x-8 xl:grid-cols-[auto_minmax(0,1fr)_17rem]">
        <Rails />
        <ol aria-label={layersFigure.list} className="space-y-7 lg:space-y-9">
          {layers.map((layer) => (
            <li key={layer.id}>
              <h3 className="text-body-s font-medium text-meta">{layer.band ?? layer.name}</h3>
              <dl className={cx("mt-3 grid pl-px pt-px", ACROSS[layer.id])}>
                {layer.boxes.map((box) => (
                  <LayerBox key={box.name} box={box} strong={layer.id === "platform"} />
                ))}
              </dl>
            </li>
          ))}
        </ol>
        <div className="col-start-2 xl:col-start-3 xl:row-start-1 xl:border-l xl:border-navy/12 xl:pl-8">
          <h3 className="text-body-s font-medium text-meta">{observability.name}</h3>
          <dl className="mt-3 grid pl-px pt-px sm:grid-cols-3 xl:grid-cols-1">
            {observability.boxes.map((box) => (
              <LayerBox key={box.name} box={box} />
            ))}
          </dl>
        </div>
      </div>
      {caption && <figcaption className="mt-2.5 text-right text-note text-meta">{caption}</figcaption>}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// The modules
// ---------------------------------------------------------------------------

/**
 * The modules on the overview, in ruled cells three across: the screenshot that stands for the
 * module, its phrase, the name and the lede. The whole cell leads to the module's page.
 */
export function ModuleTiles({ className = "" }) {
  return (
    <CellGrid items={features.map((feature) => ({ ...feature, title: feature.name }))} columns={3} list="ol" className={className}>
      {(feature) => (
        <div className="group/module relative">
          <Screenshot shot={feature.shot} zoom={false} className="transition-colors duration-normal ease-entrance group-hover/module:border-navy/50" />
          <p className="mt-6 text-body-s font-medium text-meta">{feature.phrase}</p>
          <h3 className="mt-2 font-display text-h4 font-light">
            <Link to="/products/aplant/features/$slug" params={{ slug: feature.slug }} className="after:absolute after:inset-0 after:content-['']">
              <span className="link-line">{feature.name}</span>
            </Link>
          </h3>
          <p className="mt-3 max-w-[30rem] text-body text-slate">{feature.lede}</p>
        </div>
      )}
    </CellGrid>
  );
}

// ---------------------------------------------------------------------------
// Integrations
// ---------------------------------------------------------------------------

const PROTOCOL_FACTS = ["reads", "writes", "configured", "simulator"];

/**
 * The protocols as rows that open: what each driver reads and writes, how it is configured and
 * whether a simulator ships with it. Each row is its protocol's anchor.
 */
export function ProtocolRows() {
  const { protocols, facts } = platform.integrations;
  return (
    <div className="mt-12 border-b border-navy/12 lg:mt-16">
      {protocols.map((protocol) => (
        <Disclosure
          key={protocol.id}
          id={protocol.id}
          summaryClassName="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-2 py-6 lg:grid-cols-12 lg:gap-x-5 lg:py-7"
          summary={(mark) => (
            <>
              <h3 className="col-start-1 row-start-1 font-display text-h4 font-light lg:col-span-4">{protocol.name}</h3>
              {/* As tall as the first line of the title, so the mark sits on it. */}
              <span className="col-start-2 row-start-1 flex h-[1.12em] items-center self-start font-display text-h4 lg:col-start-12 lg:justify-self-end">{mark}</span>
              <span className="col-span-2 block text-pretty text-body text-slate lg:col-span-7 lg:col-start-5 lg:row-start-1">{protocol.summary}</span>
            </>
          )}
        >
          <div className="grid-12 pb-8 lg:pb-10">
            <dl className="col-span-12 grid sm:grid-cols-2 sm:gap-x-8 lg:col-span-7 lg:col-start-5">
              {PROTOCOL_FACTS.map((key, k) => (
                <div key={key} className="border-t border-navy/12 py-5">
                  <dt className="text-body-s font-medium text-meta">{facts[k]}</dt>
                  <dd className="mt-1.5 text-body text-navy">{protocol[key]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Disclosure>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The evidence pack
// ---------------------------------------------------------------------------

/**
 * The evidence pack under the security section: what it is and the documents in it, as a plain ruled
 * list. While `evidence.confirm` is set it shows with a note when `draft` is set, and is left out otherwise.
 */
export function Evidence({ evidence }) {
  if (evidence.confirm && !draft) return null;
  return (
    <div className="grid-12 mt-16 gap-y-8 lg:mt-24">
      <div className="col-span-12 lg:col-span-5">
        <h3 className="font-display text-h3 font-light">{evidence.title}</h3>
        <p className="mt-4 max-w-[30rem] text-body text-slate">{evidence.body}</p>
        {evidence.confirm && <p className="mt-4 text-note text-meta">{confirmNote}</p>}
      </div>
      <ul className="col-span-12 border-b border-navy/12 lg:col-span-6 lg:col-start-7">
        {evidence.items.map((item) => (
          <li key={item} className="border-t border-navy/12 py-4 text-body-l text-navy">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
