import { createFileRoute } from "@tanstack/react-router";
import { CellGrid } from "@/components/site/blocks";
import { SheetHero } from "@/components/site/SheetHero";
import { HeadRow, Section } from "@/components/site/ui";
import { companyPage, principles } from "@/content/company";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/company")({
  head: () => pageHead({ title: companyPage.title, description: companyPage.description, path: "/company" }),
  staticData: { closing: companyPage.closing, cover: "paper" },
  component: CompanyPage,
});

/**
 * Who we are: the monogram set out beside the name and what the company does, with the way to its
 * services and its products, then how it works, on a navy band. The services have a page of their
 * own (/services).
 */
function CompanyPage() {
  const { monogram, approach } = companyPage;
  return (
    <>
      <SheetHero
        label={companyPage.label}
        lines={companyPage.lines}
        lede={companyPage.lede}
        actions={companyPage.actions}
        drawing="monogram"
        caption={`${monogram.title}. ${monogram.scale}`}
      />

      <Section id="principles" tone="navy" rule aria-labelledby="principles-title">
        <HeadRow id="principles-title" lines={approach.title} tone="navy" />
        <CellGrid items={principles} columns={4} tone="navy" className="mt-12 lg:mt-16" />
      </Section>
    </>
  );
}
