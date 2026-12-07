import { createFileRoute } from "@tanstack/react-router";
import { PageHero, coverPreload } from "@/components/site/PageHero";
import { CertifiedLogos } from "@/components/site/blocks";
import { HeadRow, Section, TextLink } from "@/components/site/ui";
import { certified, services, servicesPage } from "@/content/company";
import { pageHead } from "@/lib/seo";

// The engineering services page.
export const Route = createFileRoute("/services")({
  head: () =>
    pageHead({ title: servicesPage.title, description: servicesPage.description, path: "/services", links: coverPreload(servicesPage.cover.image) }),
  staticData: { closing: servicesPage.closing, cover: "photo" },
  component: ServicesPage,
});

/**
 * What the company does beside its products: the cover, the services in the order of a project as
 * one ruled list in words, and the logos of what the engineers are certified in.
 */
function ServicesPage() {
  const { cover, what } = servicesPage;
  return (
    <>
      <PageHero {...cover} />

      <Section id="what" rule aria-labelledby="what-title">
        <HeadRow id="what-title" lines={what.title}>
          {what.text}
        </HeadRow>
        <ol className="mt-12 border-b border-navy/12 lg:mt-16">
          {services.map((service) => (
            <li key={service.title} className="grid-12 gap-y-3 border-t border-navy/12 py-7 lg:py-9">
              <h3 className="col-span-12 font-display text-h4 font-light lg:col-span-5">{service.title}</h3>
              <p className="col-span-12 max-w-[38rem] text-body-l text-slate lg:col-span-6 lg:col-start-7">{service.text}</p>
            </li>
          ))}
        </ol>
        <TextLink to={what.link.to} className="mt-8">
          {what.link.label}
        </TextLink>
      </Section>

      <Section id="certified" rule aria-labelledby="certified-title">
        <HeadRow id="certified-title" lines={certified.title}>
          {certified.text}
        </HeadRow>
        <CertifiedLogos certified={certified} className="mt-12 lg:mt-16" />
      </Section>
    </>
  );
}
