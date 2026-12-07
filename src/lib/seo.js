import { company, draft } from "@/content/site";

export const SITE_URL = "https://viraengineering.com.au";

/**
 * The head of a page: its title (Title | Vira Engineering, and on the home page just Vira Engineering),
 * its description, its canonical address and, for pages deep in the site, its trail as JSON-LD.
 * Spread the result into a route's head(). The root keeps what every page shares (routes/__root.jsx).
 *
 *   path     the address with no trailing slash, as it is published
 *   noindex  keeps a built page that is not linked yet out of search engines (Licensing). While the
 *            whole site is a draft the root already says so for every page.
 *   crumbs   [{ name, path }] from the home page down to this page
 *   links    more <link> tags, such as the preload of a cover photograph
 */
export function pageHead({ title, description, path, noindex = false, links = [], crumbs }) {
  const full = !title || title === company.name ? company.name : `${title} | ${company.name}`;
  const text = description ?? company.description;
  return {
    meta: [
      { title: full },
      { name: "description", content: text },
      { property: "og:title", content: full },
      { property: "og:description", content: text },
      ...(path ? [{ property: "og:url", content: SITE_URL + path }] : []),
      ...(noindex && !draft ? [{ name: "robots", content: "noindex, nofollow" }] : []),
      ...(crumbs ? [{ "script:ld+json": trail(crumbs) }] : []),
    ],
    links: [...(path ? [{ rel: "canonical", href: SITE_URL + path }] : []), ...links],
  };
}

function trail(crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: SITE_URL + crumb.path })),
  };
}

/** The trail of a page under Aplant: the home page, Products, Aplant, then `rest`. */
export const aplantCrumbs = (...rest) => [
  { name: company.name, path: "/" },
  { name: "Products", path: "/products" },
  { name: "Aplant", path: "/products/aplant" },
  ...rest,
];
