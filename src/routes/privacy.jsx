import { Fragment } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SheetHero } from "@/components/site/SheetHero";
import { TextLink } from "@/components/site/ui";
import { privacyPage } from "@/content/company";
import { company } from "@/content/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => pageHead({ title: privacyPage.title, description: privacyPage.description, path: "/privacy" }),
  // No closing banner on this page.
  staticData: { cover: "paper" },
  component: PrivacyPage,
});

/** A paragraph in which the company's address is a link to write to it. */
function WithEmail({ text }) {
  const parts = text.split(company.email);
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <a href={`mailto:${company.email}`} className="font-medium text-navy underline decoration-navy/30 underline-offset-[0.2em] transition-colors duration-normal ease-entrance hover:decoration-navy">
          {company.email}
        </a>
      )}
    </Fragment>
  ));
}

function PrivacyPage() {
  return (
    <>
      <SheetHero label={privacyPage.label} lines={privacyPage.lines} lede={privacyPage.lede} />

      <section data-tone="paper" data-header-theme="light" aria-label="The policy" className="section bg-white text-navy">
        <div className="wrap">
          <p className="mb-8 text-body-s text-meta lg:mb-10">{privacyPage.updated}</p>
          {/* Ruled sections: the heading on the left, the text in a narrow measure on the right. */}
          <div className="border-b border-navy/12">
            {privacyPage.sections.map((section, i) => (
              <section key={section.title} id={section.id} aria-labelledby={`policy-${i}`} className="grid-12 gap-y-4 border-t border-navy/12 py-8 lg:py-11">
                <h2 id={`policy-${i}`} className="col-span-12 font-display text-h4 font-light lg:col-span-4">
                  {section.title}
                </h2>
                <div className="col-span-12 space-y-4 lg:col-span-7 lg:col-start-6">
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="max-w-[40rem] text-body text-slate">
                      <WithEmail text={paragraph} />
                    </p>
                  ))}
                  {section.links?.length > 0 && (
                    <div className="flex flex-col items-start gap-3">
                      {section.links.map((link) => (
                        <TextLink key={link.href} href={link.href} dir="out" target="_blank" rel="noopener noreferrer">
                          {link.label}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </TextLink>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
