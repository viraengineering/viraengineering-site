import { createFileRoute } from "@tanstack/react-router";
import { Evidence, Layers, ProtocolRows } from "@/components/site/aplant";
import { CellGrid, Split, TitledList } from "@/components/site/blocks";
import { FilmSection } from "@/components/site/Film";
import { PageHero, coverPreload } from "@/components/site/PageHero";
import { HeadRow, Section } from "@/components/site/ui";
import { platform } from "@/content/aplant";
import { aplantCrumbs, pageHead } from "@/lib/seo";

const PATH = "/products/aplant/platform";

export const Route = createFileRoute("/products/aplant/platform/")({
  head: () =>
    pageHead({
      title: platform.title,
      description: platform.description,
      path: PATH,
      links: coverPreload(platform.cover.image),
      crumbs: aplantCrumbs({ name: "Platform", path: PATH }),
    }),
  staticData: { closing: platform.closing, cover: "photo" },
  component: PlatformPage,
});

/**
 * Everything technical about Aplant on one page: architecture, integrations, deployment and security,
 * each a section with its own id. The protocols open one at a time.
 */
function PlatformPage() {
  const { cover, architecture, film, principles, integrations, deployment, security } = platform;
  return (
    <>
      <PageHero {...cover} />

      <Section id="architecture" rule aria-labelledby="architecture-title">
        <HeadRow id="architecture-title" lines={architecture.title}>
          {architecture.text}
        </HeadRow>
        <Layers />
        <CellGrid items={principles.items} columns={3} className="mt-16 lg:mt-24" />
      </Section>

      {/* The walkthrough film of the architecture follows the drawing. */}
      <FilmSection id="in-use" name={film} autoPlay />

      <Section id="integrations" rule aria-labelledby="integrations-title">
        <HeadRow id="integrations-title" lines={integrations.title}>
          {integrations.text}
        </HeadRow>
        <ProtocolRows />
      </Section>

      <Section id="deployment" rule aria-labelledby="deployment-title">
        <HeadRow id="deployment-title" lines={deployment.title}>
          {deployment.text}
        </HeadRow>
        <CellGrid items={deployment.items} columns={3} className="mt-12 lg:mt-16" />
      </Section>

      <Section id="security" rule aria-labelledby="security-title">
        <Split titleId="security-title" lines={security.title}>
          <TitledList items={security.items} />
        </Split>
        <Evidence evidence={security.evidence} />
      </Section>
    </>
  );
}
