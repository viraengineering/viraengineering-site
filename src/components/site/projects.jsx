import { useState } from "react";
import { projects } from "@/content/company";
import { Screenshot } from "./Screenshot";
import { Arrow, Stroke, cx } from "./ui";

const SIZES = "(min-width: 1440px) 42rem, (min-width: 768px) 48vw, 100vw";
const ROWS = "row-span-6 grid grid-cols-1 grid-rows-subgrid gap-y-0";

/**
 * The projects as cards, two across from 768 px (the projects page): the pictures (they enlarge),
 * the project and its location, the name, what was done, its scope in ruled lines and its figures under a rule, side by side.
 * The pictures, the scope and the figures are each optional (`projects` in company.js).
 *
 * Each part of a card sits on a row the cards beside it share, so the parts start level across the
 * page however long each one runs.
 */
export function ProjectCards({ className = "" }) {
  return (
    <ul className={cx("grid gap-x-14 gap-y-16 md:grid-cols-2", className)}>
      {projects.map((project) => (
        <li key={project.slug} className={ROWS}>
          <article aria-labelledby={`project-${project.slug}`} className={ROWS}>
            {project.shots?.length > 0 && <Shots shots={project.shots} name={project.title} className="row-start-1" />}
            {/* The project's name: navy, medium, behind the amber stroke; where it is, lighter, after it. */}
            <p className={cx("row-start-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-h5 font-medium text-navy", project.shots?.length > 0 && "mt-6")}>
              <Stroke />
              {project.place}
              {project.location && <span className="font-normal text-slate">{project.location}</span>}
            </p>
            <h2 id={`project-${project.slug}`} className="row-start-3 mt-3 font-display text-h3 font-light">
              {project.title}
            </h2>
            <p className="row-start-4 mt-4 max-w-[34rem] text-body text-slate">{project.text}</p>
            {project.scope?.length > 0 && (
              <ul className={cx("row-start-5 mt-6 border-t border-navy/12", !project.facts?.length && "border-b")}>
                {project.scope.map((item) => (
                  <li key={item.title} className="border-b border-navy/12 py-3 text-body-s text-slate last:border-b-0">
                    <span className="font-medium text-navy">{item.title}.</span> {item.body}
                  </li>
                ))}
              </ul>
            )}
            {project.facts?.length > 0 && (
              <dl
                className={cx("row-start-6 grid border-t border-navy/12", !project.scope?.length && "mt-6")}
                style={{ gridTemplateColumns: `repeat(${project.facts.length}, minmax(0, 1fr))` }}
              >
                {project.facts.map((fact) => (
                  <div key={fact.label} className="flex flex-col-reverse pt-5 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-navy/12 [&:not(:first-child)]:pl-5">
                    <dt className="mt-1 text-body-s text-slate">{fact.label}</dt>
                    <dd className="font-display text-h4 font-light sm:text-h3">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}

/**
 * A project's pictures: one at a time, with the screen's name under it and,
 * when there are more, the previous and next buttons and where we are ("1 / 2"). Nothing moves on its
 * own; the last leads back to the first. A picture still enlarges on a click, and enlarged it carries
 * the same two buttons, so the pictures can be gone through without closing it.
 */
function Shots({ shots, name, className = "" }) {
  const [i, setI] = useState(0);
  const shot = shots[i];
  const many = shots.length > 1;
  const go = (step) => setI((i + step + shots.length) % shots.length);
  const button =
    "grid size-10 place-items-center border border-navy/15 text-navy transition-colors duration-normal ease-entrance hover:border-signal hover:bg-signal";
  return (
    <section aria-roledescription={many ? "carousel" : undefined} aria-label={`Pictures: ${name}`} className={className}>
      <Screenshot shot={shot} sizes={SIZES} step={many ? { onStep: go, at: `${i + 1} / ${shots.length}` } : undefined} />
      <div className="mt-3 flex min-h-10 items-center justify-between gap-4">
        <p className="text-body-s text-meta" aria-live={many ? "polite" : undefined}>
          {many && <span className="sr-only">{`Picture ${i + 1} of ${shots.length}: `}</span>}
          {shot.screen}
        </p>
        {many && (
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className={button}>
              <Arrow dir="left" />
            </button>
            <span aria-hidden="true" className="min-w-[3ch] text-center text-body-s tabular-nums text-slate">
              {i + 1} / {shots.length}
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Next picture" className={button}>
              <Arrow />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
