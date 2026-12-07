import { createFileRoute } from "@tanstack/react-router";
import { SheetHero } from "@/components/site/SheetHero";
import { companyPage } from "@/content/company";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/company")({
  head: () => pageHead({ title: companyPage.title, description: companyPage.description, path: "/company" }),
  staticData: { closing: companyPage.closing, cover: "paper" },
  component: CompanyPage,
});

/**
 * Who we are: the monogram set out beside the name and what the company does, with the way to its
 * services and its products. The services have a page of their own (/services).
 */
function CompanyPage() {
  const { monogram } = companyPage;
  return (
    <SheetHero
      label={companyPage.label}
      lines={companyPage.lines}
      lede={companyPage.lede}
      actions={companyPage.actions}
      drawing="monogram"
      caption={`${monogram.title}. ${monogram.scale}`}
    />
  );
}
