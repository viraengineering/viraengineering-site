import { Link } from "@tanstack/react-router";
import { licensingLinked } from "@/content/aplant";
import { products } from "@/content/products";
import { company, cta } from "@/content/site";
import { Logo } from "./Logo";
import { ARRIVE, Arrow, Button, Course, Picture, cx } from "./ui";

/**
 * The closing banner: long-exposure light trails on navy, over the white footer, the line of the
 * page (`staticData.closing` of its route) and the one action of the site. The only centred block on it.
 */
export function ClosingBanner({ title }) {
  return (
    <section data-header-theme="dark" aria-labelledby="closing-title" className="relative overflow-hidden bg-navy-deep text-white">
      <Picture name="light-trails" sizes="100vw" className="!absolute inset-0 h-full w-full" imgClassName="opacity-90" position="50% 60%" />
      {/* Solid navy for the last stretch, so the banner ends on a clean edge over the white footer. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-navy-deep/60 via-navy-deep/75 via-55% to-navy-deep to-90% sm:from-navy-deep/35 sm:via-navy-deep/55" />
      <div className="wrap relative flex min-h-[28rem] flex-col items-center justify-center py-24 text-center lg:min-h-[36rem]">
        <Course as="h2" id="closing-title" className="max-w-[48rem] font-display text-h2 font-light [&_.course]:mx-auto">
          {title}
        </Course>
        <Button to={cta.to} variant="light" className="mt-10">
          {cta.label}
        </Button>
      </div>
    </section>
  );
}

const LINK = "text-body text-navy/80 transition-colors duration-normal ease-entrance hover:text-navy";

/** The four columns of the title block. Aplant's are places on its overview and its platform page. */
const COLUMNS = [
  { title: "Products", links: products.map((p) => ({ to: p.to, label: p.name })) },
  {
    title: "Aplant",
    links: [
      { to: "/products/aplant", hash: "at-work", label: "At work" },
      { to: "/products/aplant", hash: "modules", label: "Modules" },
      { to: "/products/aplant/platform", label: "Platform" },
      ...(licensingLinked ? [{ to: "/products/aplant/licensing", label: "Licensing" }] : []),
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/company", label: "About" },
      { to: "/services", label: "Services" },
      { to: "/projects", label: "Projects" },
      { to: "/industries", label: "Industries" },
      { to: cta.to, label: "Contact" },
    ],
  },
  { title: "Legal", links: [{ to: "/privacy", label: "Privacy policy" }] },
];

// Where each cell draws its rules: two across on a phone, four across from 768 px, and from
// 1280 px beside the logo, with a rule between every cell and none above.
const EDGE = [
  "pr-4 xl:border-l xl:pl-7",
  "border-l pl-5 pr-4 md:pl-6 xl:pl-7",
  "pr-4 md:border-l md:pl-6 xl:pl-7",
  "border-l pl-5 pr-4 md:pl-6 xl:pl-7",
];

function FooterLink({ link }) {
  if (link.href) {
    // The arrow stays with the last word when a narrow column wraps the label.
    const words = link.label.split(" ");
    const last = words.pop();
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={LINK}>
        {words.length > 0 && `${words.join(" ")} `}
        <span className="whitespace-nowrap">
          {last}
          <Arrow dir="out" className="ml-1.5 inline-block align-[-0.15em]" />
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link to={link.to} hash={link.hash} hashScrollIntoView={link.hash ? ARRIVE : undefined} className={LINK}>
      {link.label}
    </Link>
  );
}

/**
 * The footer is laid out like the title block of a drawing, on white so the logo keeps its own
 * colours (it is never shown in white): ruled cells, the official logo at a
 * size where its second line reads, then a last line with the copyright and the way back to the top.
 */
export function Footer() {
  return (
    <footer data-header-theme="light" className="bg-white text-navy">
      <div className="wrap pt-6 lg:pt-10">
        <div className="grid border-t border-navy/25 xl:grid-cols-12">
          <div className="py-10 lg:py-14 xl:col-span-4 xl:pr-10">
            <Link to="/" aria-label={`${company.name}, home`} className="inline-block">
              <Logo className="h-[5.5rem] lg:h-24" />
            </Link>
            <p className="mt-8 max-w-[27rem] text-body-l text-navy/75">{company.description}</p>
            <a href={`mailto:${company.email}`} className="group/link mt-6 inline-flex py-1 text-body font-medium text-navy">
              <span className="link-line">
                {company.email}
              </span>
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 md:grid-cols-4 xl:col-span-8">
            {COLUMNS.map((column, i) => (
              <div key={column.title} className={cx("border-t border-navy/12 py-8 lg:py-10 xl:border-t-0 xl:py-14", EDGE[i])}>
                <h2 className="text-body-s font-medium text-navy/70">{column.title}</h2>
                <ul className="mt-5 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* The last line: who issued the site, and the way back up. */}
        <div className="flex items-center justify-between gap-4 border-t border-navy/25 py-5 text-body-s text-navy/70">
          <p>
            © {new Date().getFullYear()} {company.name}
          </p>
          <a href="#top" className="inline-flex items-center gap-2 text-navy/85 transition-colors duration-normal ease-entrance hover:text-navy">
            Back to top <Arrow dir="up" />
          </a>
        </div>
      </div>
    </footer>
  );
}
