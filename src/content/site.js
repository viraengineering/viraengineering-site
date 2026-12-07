// What every page shares: the company, the navigation, the action, the title block.
// The rest of the copy is split by subject in this folder:
//   products.js    the three products, the products index, DRECT, TrackCMDB
//   aplant.js      the Aplant overview, the platform page, licensing
//   features.js    the Aplant modules
//   films.js       the animations of Aplant
//   industries.js  the sectors
//   company.js     Services, Company, Contact, Privacy
//
// While `draft` is true, search engines are asked not to index the site and draft notes show.

export const draft = false;

export const company = {
  name: "Vira Engineering",
  short: "Vira",
  tagline: "Engineering, delivered to completion",
  // The footer, and the description every page falls back on.
  description: "Vira Engineering designs and delivers control and monitoring systems and the software around them.",
  email: "info@viraengineering.com.au",
  // The bar of the picture that link previews show (scripts/og.js), beside the region.
  field: "Control and monitoring systems",
  region: "Australia and New Zealand",
};

/** The links of the header after the Products menu. */
export const nav = [
  { to: "/services", label: "Services" },
  { to: "/projects", label: "Projects" },
  { to: "/industries", label: "Industries" },
  { to: "/company", label: "Company" },
];

/** The one action of the site. */
export const cta = { to: "/contact", label: "Request a demo" };

/** The note on a sentence still to be confirmed. It shows only while `draft` is true. */
export const confirmNote = "Draft: to be confirmed before publishing.";

/** The cover of the home page. */
export const home = {
  title: company.name,
  description:
    "Vira Engineering designs and delivers control and monitoring systems, and the software that delivers a project, controls its assets and runs it once it is live.",
  closing: "Tell us about your project.",
  cover: {
    label: "Vira Engineering",
    lines: ["Engineering, delivered", "to completion."],
    lede: "Our engineers take control and monitoring systems for power systems, water facilities, road tunnels and motorways from concept to handover: setting up processes, requirements, design, configuration management, testing and commissioning. And we offer the software tools to deliver a project, control its assets and run it once it is live.",
    // The film plays behind the headline; the picture is its first frame, so the film starts from
    // what is already there.
    image: "film-lane-closure-level",
    film: "lane-closure-level",
    alt: "Aplant's schematic of a twin-bore road tunnel, with the lane signals, cameras and message signs along both bores",
    dim: true,
    actions: [
      { to: "/", hash: "products", label: "See our products" },
      { to: "/contact", label: "Request a demo" },
    ],
  },
};

/** The page for an address that has no page. `title` names it in the browser tab. */
export const notFound = {
  title: "Page not found",
  label: "404",
  lines: ["Sheet not found"],
  lede: "No sheet is filed at this address. It may have been renumbered or withdrawn from the set.",
  actions: [
    { to: "/", label: "Back to home" },
    { to: "/products", label: "See our products" },
  ],
};
