import { featuresPage } from "@/content/features";
import { HeadRow, Section, TextLink } from "./ui";

// The part of a module's page (routes/products/aplant/features/$slug.jsx) under its cover and its film.

/**
 * "What it does": the module's rows, the title on the left and the words from column 7, like the
 * other rows of the Aplant pages. Under them a link back to all the modules on the overview.
 */
export function FeatureRows({ id = "capabilities", rows }) {
  const intro = featuresPage.rows;
  return (
    <Section id={id} rule aria-labelledby={`${id}-title`}>
      <HeadRow id={`${id}-title`} lines={intro.title} />
      <ul className="mt-12 border-b border-navy/12 lg:mt-16">
        {rows.map((row) => (
          <li key={row.title} className="grid-12 gap-y-3 border-t border-navy/12 py-7 lg:py-9">
            <h3 className="col-span-12 text-balance font-display text-h4 font-light lg:col-span-6">{row.title}</h3>
            <p className="col-span-12 max-w-[36rem] text-pretty text-body text-slate lg:col-span-6 lg:col-start-7">{row.body}</p>
          </li>
        ))}
      </ul>
      <TextLink to="/products/aplant" hash="modules" dir="left" className="mt-10">
        {featuresPage.all}
      </TextLink>
    </Section>
  );
}
