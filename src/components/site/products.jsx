import { capabilitiesHead, entries, products } from "@/content/products";
import { CellGrid } from "./blocks";
import { Screenshot } from "./Screenshot";
import { HeadRow, Section, TextLink } from "./ui";

// The parts of the pages about the three products: the products in the order of a project (home page
// and products page) and "What it does" on the DRECT and TrackCMDB pages.

/**
 * The products in the order a project meets them: each the stage it serves, its name, one sentence,
 * a link, and beside it the screenshot that will stand for it. A line of time, not a flow of data
 * between the products (they are separate). With `head` the section opens with its own headline and
 * introduction (home page); without, the page's cover names it (products page).
 */
export function ProductEntries({ id = "products", head, className = "" }) {
  const named = Boolean(head);
  const Name = named ? "h3" : "h2";
  return (
    <Section
      id={id}
      rule={named}
      aria-labelledby={named ? `${id}-title` : undefined}
      aria-label={named ? undefined : entries.title}
      className={className}
    >
      {named && (
        <HeadRow id={`${id}-title`} lines={head.title}>
          {head.text}
        </HeadRow>
      )}
      <ol className={named ? "mt-12 border-b border-navy/12 lg:mt-16" : "border-b border-navy/12"}>
        {products.map((product) => (
            <li key={product.slug} className="grid-12 gap-y-8 border-t border-navy/12 py-10 lg:items-center lg:py-14">
              <div className="col-span-12 lg:col-span-5">
                {/* The stage on an amber band: navy on amber reads at 5.8:1,
                    where amber letters on white would read at 2.6:1. */}
                <p className="inline-block bg-signal px-3 py-1 font-display text-h4 font-normal text-navy">{product.stage}</p>
                <Name className="mt-3 font-display text-h2 font-light">{product.name}</Name>
                <p className="mt-5 max-w-[30rem] text-body-l text-slate">{product.line}</p>
                <TextLink to={product.to} className="mt-6">
                  See {product.name}
                </TextLink>
              </div>
              <div className="col-span-12 md:col-span-10 lg:col-span-6 lg:col-start-7">
                <Screenshot shot={product.shot} />
              </div>
            </li>
        ))}
      </ol>
    </Section>
  );
}

/** "What it does" on a product page: the capabilities in ruled cells three across, a title and a sentence each. */
export function Capabilities({ id = "capabilities", items }) {
  return (
    <Section id={id} rule aria-labelledby={`${id}-title`}>
      <HeadRow id={`${id}-title`} lines={capabilitiesHead.title} />
      <CellGrid items={items} columns={3} className="mt-12 lg:mt-16" />
    </Section>
  );
}

/**
 * Screenshots of a product under what it does, one to a row with what it shows at its side.
 * `screens` { title, items: [{ image, title, text, alt }] }.
 */
export function Screens({ id = "screens", screens }) {
  if (!screens?.items?.length) return null;
  return (
    <Section id={id} rule aria-labelledby={`${id}-title`}>
      <HeadRow id={`${id}-title`} lines={screens.title} />
      <ul className="mt-12 lg:mt-16">
        {screens.items.map((item) => (
          <li key={item.image} className="grid-12 gap-y-6 border-t border-navy/12 py-8 lg:items-center lg:py-10">
            <Screenshot shot={item} sizes="(min-width: 1440px) 50rem, (min-width: 1024px) 58vw, 100vw" className="col-span-12 lg:col-span-7" />
            <div className="col-span-12 lg:col-span-4 lg:col-start-9">
              <h3 className="font-display text-h4 font-light">{item.title}</h3>
              <p className="mt-3 max-w-[34rem] text-body text-slate">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
