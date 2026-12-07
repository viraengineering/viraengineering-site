import { useRef, useState } from "react";
import { features } from "@/content/features";
import { filmPage, films } from "@/content/films";
import media from "@/content/media.json";
import { Film } from "./Film";
import { useStill } from "./still";
import { HeadRow, Picture, Section, Stroke, TextLink, cx } from "./ui";

/** Where a film belongs: the module it shows, or the platform page for the walk through the architecture. */
function home(name) {
  const feature = features.find((f) => f.film === name);
  if (feature) return { to: "/products/aplant/features/$slug", params: { slug: feature.slug }, label: feature.name };
  return { to: "/products/aplant/platform", label: "the platform" };
}

/**
 * The animations in one place: a large player and, beside it (under it below 1024 px), the
 * list of the films, each with its still, its name and the module it shows. With `autoPlay` (the
 * Aplant page) the first film starts by itself when it comes on
 * screen, as on the platform page; without it, it waits for a click. A film picked from the list
 * starts at once, and on a phone the player is brought into view. Under the player: what the film shows and a link to its page.
 * Not a carousel: nothing changes unless the visitor picks it.
 */
export function FilmGallery({ id = "at-work", title, text, names, more, autoPlay = false }) {
  const shown = names.filter((name) => films[name] && media[`film-${name}`]);
  const [current, setCurrent] = useState(shown[0]);
  // How many times a film has been picked: each pick mounts the player afresh, so picking the film
  // that is already in it starts it too.
  const [picks, setPicks] = useState(0);
  const player = useRef(null);
  const still = useStill();
  if (!current) return null;
  const film = films[current];
  const target = home(current);

  function pick(name) {
    setCurrent(name);
    setPicks((n) => n + 1);
    const box = player.current?.getBoundingClientRect();
    const header = document.getElementById("site-header")?.offsetHeight ?? 0;
    if (box && (box.top < header || box.bottom > window.innerHeight)) {
      player.current.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    }
  }

  return (
    <Section id={id} rule aria-labelledby={`${id}-title`}>
      <HeadRow id={`${id}-title`} lines={title}>
        {text}
      </HeadRow>
      <div className="grid-12 mt-12 gap-y-10 lg:mt-16">
        <div className="col-span-12 lg:col-span-8">
          <figure ref={player}>
            <Film key={`${current}-${picks}`} name={current} title={film.title.join(" ")} autoPlay={picks > 0 ? "picked" : autoPlay} />
            <figcaption className="mt-2.5 text-right text-note text-meta">{filmPage.note}</figcaption>
          </figure>
          <div className="mt-6 max-w-[40rem] lg:mt-8">
            <p className="font-display text-h4 font-light">{film.title.join(" ")}</p>
            <p className="mt-3 text-body-l text-slate">{film.text}</p>
            <TextLink to={target.to} params={target.params} className="mt-5">
              {more} {target.label}
            </TextLink>
          </div>
        </div>

        <ul aria-label="The animations" className="col-span-12 self-start border-b border-navy/12 lg:col-span-4">
          {shown.map((name) => {
            const on = name === current;
            return (
              <li key={name} className="border-t border-navy/12">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(name)}
                  className={cx(
                    "group/pick flex w-full items-center gap-4 px-3 py-3.5 text-left transition-colors duration-normal ease-entrance hover:bg-mist focus-visible:-outline-offset-2",
                    on && "bg-mist"
                  )}
                >
                  <Picture name={`film-${name}`} sizes="7rem" className="aspect-video w-24 shrink-0 sm:w-28" />
                  <span className="min-w-0 flex-1">
                    <span className={cx("flex items-center gap-2.5 font-display text-h5", on ? "font-normal" : "font-light")}>
                      {on && <Stroke />}
                      {films[name].title.join(" ")}
                    </span>
                    <span className="mt-1 block text-body-s text-slate">{home(name).label.replace(/^the /, "The ")}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
