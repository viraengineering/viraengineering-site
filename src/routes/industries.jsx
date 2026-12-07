import { Link, createFileRoute } from "@tanstack/react-router";
import { Split } from "@/components/site/blocks";
import { PageHero, coverPreload } from "@/components/site/PageHero";
import { Figure, Picture, Section } from "@/components/site/ui";
import { featureBySlug } from "@/content/features";
import { industriesPage, sectors } from "@/content/industries";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/industries")({
  head: () =>
    pageHead({ title: industriesPage.title, description: industriesPage.description, path: "/industries", links: coverPreload(industriesPage.cover.image) }),
  staticData: { closing: industriesPage.closing, cover: "photo" },
  component: IndustriesPage,
});

/**
 * A sector: its name and its photograph on the left, held in view on wide screens; on the right one
 * paragraph (the problem and what Aplant does about it) and the modules that matter there, each a
 * link to its page. The section carries the sector's id, where the sector rows of the home page lead.
 */
function SectorEntry({ sector }) {
  const titleId = `${sector.id}-title`;
  return (
    <Section id={sector.id} rule aria-labelledby={titleId}>
      <Split
        titleId={titleId}
        lines={[sector.name]}
        aside={
          <Figure className="mt-8 lg:mt-10">
            <Picture
              name={sector.image}
              alt={sector.alt}
              position={sector.position}
              sizes="(min-width: 1440px) 35rem, (min-width: 1024px) 39vw, 100vw"
              className="aspect-[3/2] w-full"
            />
          </Figure>
        }
      >
        <p className="max-w-[36rem] text-pretty text-body-l text-navy">{sector.text}</p>
        <div className="mt-10 border-y border-navy/12 py-7 lg:py-8">
          <h3 className="text-body-s font-medium text-meta">{industriesPage.modules}</h3>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-body-l">
            {sector.modules.map((slug) => (
              <li key={slug}>
                <Link to="/products/aplant/features/$slug" params={{ slug }}>
                  <span className="link-line">{featureBySlug[slug].name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Split>
    </Section>
  );
}

function IndustriesPage() {
  return (
    <>
      <PageHero {...industriesPage.cover} />
      {sectors.map((sector) => (
        <SectorEntry key={sector.id} sector={sector} />
      ))}
    </>
  );
}
