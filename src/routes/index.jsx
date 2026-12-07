import { createFileRoute } from "@tanstack/react-router";
import { CellGrid, SectorRows } from "@/components/site/blocks";
import { PageHero, coverPreload } from "@/components/site/PageHero";
import { ProductEntries } from "@/components/site/products";
import { HeadRow, Section } from "@/components/site/ui";
import { services, servicesPage } from "@/content/company";
import { entries } from "@/content/products";
import { home } from "@/content/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => pageHead({ title: home.title, description: home.description, path: "/", links: coverPreload(home.cover.image) }),
  staticData: { closing: home.closing, cover: "photo" },
  component: HomePage,
});

/** The engineering services: what the engineers do for a client, a cell each. */
function ServicesBand() {
  const { band } = servicesPage;
  return (
    <Section id="services" rule aria-labelledby="services-title">
      <HeadRow id="services-title" lines={band.title}>
        {band.text}
      </HeadRow>
      <CellGrid items={services.map(({ title, short }) => ({ title, body: short }))} columns={3} className="mt-12 lg:mt-16" />
    </Section>
  );
}

/** The home page: the cover, the products in the order of a project, the engineering services, the sectors. Aplant's lane closure film plays in the cover. */
function HomePage() {
  return (
    <>
      <PageHero {...home.cover} />
      <ProductEntries head={entries.home} />
      <ServicesBand />
      <SectorRows />
    </>
  );
}
