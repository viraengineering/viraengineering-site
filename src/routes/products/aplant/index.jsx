import { createFileRoute } from "@tanstack/react-router";
import { LayerSummary, ModuleTiles } from "@/components/site/aplant";
import { CellGrid } from "@/components/site/blocks";
import { DemoSection } from "@/components/site/DemoSection";
import { FilmGallery } from "@/components/site/FilmGallery";
import { PageHero, coverPreload } from "@/components/site/PageHero";
import { Button, HeadRow, Section, TextLink } from "@/components/site/ui";
import { licensingLinked, overview } from "@/content/aplant";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/products/aplant/")({
  head: () =>
    pageHead({
      title: overview.title,
      description: overview.description,
      path: "/products/aplant",
      links: coverPreload(overview.cover.image),
    }),
  staticData: { closing: overview.closing, cover: "photo" },
  component: AplantPage,
});

/**
 * Aplant on one page: the films first, then the modules (each leads to its page), the tunnel demo,
 * and how it is built (which leads to the platform page).
 */
function AplantPage() {
  const { atWork, modules, built } = overview;
  return (
    <>
      <PageHero {...overview.cover} />

      <FilmGallery id="at-work" title={atWork.title} text={atWork.text} names={atWork.films} more={atWork.more} autoPlay />

      <Section id="modules" rule aria-labelledby="modules-title">
        <HeadRow id="modules-title" lines={modules.title}>
          {modules.text}
        </HeadRow>
        <ModuleTiles className="mt-12 lg:mt-16" />
      </Section>

      <DemoSection />

      <Section id="built" rule aria-labelledby="built-title">
        <HeadRow id="built-title" lines={built.title}>
          {built.text}
        </HeadRow>
        <div className="grid-12 mt-12 lg:mt-16">
          <div className="col-span-12 lg:col-span-8">
            <LayerSummary caption={built.caption} />
          </div>
        </div>
        <CellGrid items={built.notes} columns={3} className="mt-12 lg:mt-16" />
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button to="/products/aplant/platform">{built.link}</Button>
          {licensingLinked && <TextLink to="/products/aplant/licensing">{built.licensing}</TextLink>}
        </div>
      </Section>
    </>
  );
}
