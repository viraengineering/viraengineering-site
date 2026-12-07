import { createFileRoute } from "@tanstack/react-router";
import { CellGrid } from "@/components/site/blocks";
import { SheetHero } from "@/components/site/SheetHero";
import { HeadRow, Section } from "@/components/site/ui";
import { licensing, licensingLinked } from "@/content/aplant";
import { aplantCrumbs, pageHead } from "@/lib/seo";

const PATH = "/products/aplant/licensing";

// Built, but linked from nowhere and kept out of search engines until `licensingLinked` (content/aplant.js).
export const Route = createFileRoute("/products/aplant/licensing")({
  head: () =>
    pageHead({
      title: licensing.title,
      description: licensing.description,
      path: PATH,
      noindex: !licensingLinked,
      crumbs: aplantCrumbs({ name: "Licensing", path: PATH }),
    }),
  staticData: { closing: licensing.closing, cover: "paper" },
  component: LicensingPage,
});

function LicensingPage() {
  const { review, cost } = licensing;
  return (
    <>
      <SheetHero label={licensing.label} lines={licensing.lines} size="h1" lede={licensing.lede} />

      <Section id="review" rule aria-labelledby="review-title">
        <HeadRow id="review-title" lines={review.title}>
          {review.text}
        </HeadRow>
        <CellGrid items={review.items} columns={3} className="mt-12 lg:mt-16" />
      </Section>

      <Section id="cost" rule aria-labelledby="cost-title">
        <HeadRow id="cost-title" lines={cost.title}>
          {cost.text}
        </HeadRow>
      </Section>
    </>
  );
}
