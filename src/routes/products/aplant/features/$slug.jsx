import { createFileRoute, notFound } from "@tanstack/react-router";
import { FeatureRows } from "@/components/site/feature";
import { FilmSection } from "@/components/site/Film";
import { Screenshot } from "@/components/site/Screenshot";
import { SheetHero } from "@/components/site/SheetHero";
import { featureBySlug, featuresPage } from "@/content/features";
import { aplantCrumbs, pageHead } from "@/lib/seo";

/** The description of a module page: the module in Aplant, then its lede. */
const describe = (feature) => `${feature.name} in Aplant: ${feature.lede.charAt(0).toLowerCase()}${feature.lede.slice(1)}`;

export const Route = createFileRoute("/products/aplant/features/$slug")({
  loader: ({ params }) => {
    if (!featureBySlug[params.slug]) throw notFound();
  },
  head: ({ params }) => {
    const feature = featureBySlug[params.slug];
    if (!feature) return {};
    const path = `/products/aplant/features/${feature.slug}`;
    return pageHead({
      title: `${feature.name} | Aplant`,
      description: describe(feature),
      path,
      crumbs: aplantCrumbs({ name: feature.name, path }),
    });
  },
  staticData: { closing: featuresPage.closing, cover: "paper" },
  component: FeaturePage,
});

// The label over the name is the module's `phrase`; beside the words, its screenshot. The module's
// film, where there is one, comes straight after.
function FeaturePage() {
  const { slug } = Route.useParams();
  const feature = featureBySlug[slug];
  return (
    <>
      <SheetHero key={feature.slug} label={feature.phrase} lines={[feature.name]} size="h1" lede={feature.lede} aside={<Screenshot shot={feature.shot} />} />
      {feature.film && <FilmSection key={`film-${feature.slug}`} name={feature.film} />}
      <FeatureRows key={`rows-${feature.slug}`} rows={feature.rows} />
    </>
  );
}
