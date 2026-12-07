// The three products, in the order every menu and page lists them: DRECT, TrackCMDB, Aplant.
//
//  `taglineLines`  where the tagline breaks when it is the headline of the product's page
//  `stage`, `line` what the product does in the life of a project, and its one sentence there
//  `shot`          the screenshot that stands for the product (components/site/Screenshot.jsx): a
//                  placeholder until it has an `image`
//  `closing`       the line of the closing band on the product's pages

export const products = [
  {
    slug: "drect",
    name: "DRECT",
    to: "/products/drect",
    tagline: "Targeted issue management for engineering projects.",
    taglineLines: ["Targeted issue management", "for engineering projects."],
    lede: "Requirements, defects, changes and tests on one traceable line, built for road and rail programmes.",
    stage: "Deliver",
    line: "DRECT tracks requirements, defects, changes and tests through delivery.",
    shot: {
      screen: "DRECT: a system requirement",
      image: "drect-requirement",
      alt: "DRECT showing a tunnel system requirement, with its source standard and clause, its status, and its RFI and variation references.",
    },
    closing: "Talk to us about DRECT.",
    description:
      "DRECT is targeted issue management for engineering projects: requirements, defects, changes and tests on one traceable line from specification to proof.",
  },
  {
    slug: "trackcmdb",
    name: "TrackCMDB",
    to: "/products/trackcmdb",
    tagline: "Configuration and version control for engineering projects.",
    taglineLines: ["Configuration and", "version control", "for engineering projects."],
    lede: "TrackCMDB was born from the need to track the assets of a project. It grew into one controlled register for any configuration a project depends on, including the IO list and the cable schedule. Every change is recorded and can be rolled back, and every version can be compared.",
    stage: "Control",
    line: "TrackCMDB keeps a project's configuration under version control, from its assets to its IO list and cable schedule.",
    shot: {
      screen: "TrackCMDB: the asset register",
      image: "trackcmdb-register",
      alt: "TrackCMDB's asset register filtered to the jet fans of a motorway tunnel, each with its location, chainage, firmware, configuration revision and status, and a note of the changes since version 02.",
    },
    closing: "Talk to us about TrackCMDB.",
    description:
      "TrackCMDB is configuration and version control for engineering projects: built to track a project's assets, it now holds any of its configuration, including the IO list and the cable schedule, with every change recorded and every version kept.",
  },
  {
    slug: "aplant",
    name: "Aplant",
    to: "/products/aplant",
    tagline: "The operations platform for the infrastructure people rely on every day.",
    taglineLines: ["The operations platform", "for the infrastructure", "people rely on every day."],
    lede: "Aplant collects, alarms, controls and explains across tunnels, motorways, water and power.",
    stage: "Operate",
    line: "Aplant runs the plant once it is live, for the people who operate and maintain it.",
    shot: {
      screen: "Aplant: Ops UI",
      image: "aplant-ops",
      alt: "Aplant's tunnel schematic with the left lane closed around a stopped vehicle: red crosses and merge arrows on the lane signals, lowered speed limits behind them, and the message signs warning of the incident.",
    },
    closing: "See Aplant on your plant.",
  },
];

export const productBySlug = Object.fromEntries(products.map((p) => [p.slug, p]));

/** The product rows: `title` names them where no heading does, `home` opens them on the home page. */
export const entries = {
  title: "Deliver, control, operate",
  home: {
    title: ["Our products"],
    text: "Software you can use on your own project, with or without our engineers. There is one product for each stage: DRECT while the project is delivered, TrackCMDB to keep its configuration under control, and Aplant to operate what was built.",
  },
};

/** The products index (`/products`). */
export const productsPage = {
  title: "Products",
  description: "Vira Engineering's products: DRECT to deliver a project, TrackCMDB to control its configuration and every version of it, and Aplant to operate what was built.",
  label: "Products",
  lines: ["Our products"],
  lede: "DRECT delivers the project, TrackCMDB controls its configuration and every version of it, and Aplant operates what was built. Each stands on its own.",
  closing: "Tell us about your project.",
};

/** The one section of a product page under its cover. */
export const capabilitiesHead = { title: ["What it does"] };

export const drect = {
  label: "Products",
  // More of the product, under what it does.
  screens: {
    title: ["A look inside"],
    items: [
      {
        image: "drect-defects",
        title: "Defects to closure",
        text: "The defect register: every defect with its severity and where it stands, from the first report to the fix.",
        alt: "DRECT's defect register for a motorway tunnel: each defect with its severity and its status.",
      },
      {
        image: "drect-changes",
        title: "Engineering changes",
        text: "Each change moves from draft through review and implementation to complete, and the register shows where it is.",
        alt: "DRECT's register of engineering changes, each with its status: draft, in review, in implementation, complete.",
      },
      {
        image: "drect-workflow",
        title: "A workflow for each item",
        text: "Requirements, defects and changes each follow their own steps, with the way back when something needs a second look.",
        alt: "The workflow of a system requirement in DRECT: pending, allocated, verified and finished, with the way back for a re-assessment.",
      },
    ],
  },
  capabilities: [
    {
      title: "Requirements traced",
      body: "Every requirement is linked to the one it supports, so the programme can show at any point what is covered and what is not.",
    },
    {
      title: "Compliance you can trust",
      body: "Compliance and verification roll up from the requirements beneath as a reviewed step, never silently.",
    },
    {
      title: "Defects, changes and comments",
      body: "Defects, punch lists, change requests and stakeholder comments each follow their own workflow to closure, with approvals recorded.",
    },
    {
      title: "Testing with evidence",
      body: "Each test run records a verdict for every step, with evidence attached, traced back to the requirement.",
    },
    {
      title: "Excel in and out",
      body: "Existing registers are imported with a check before anything is saved. Reports export in saved layouts, and live feeds keep Power BI current.",
    },
    {
      title: "Secure and recoverable",
      body: "Projects are kept apart, every change goes in an audit log, administrators sign in with a second factor and can back up and restore.",
    },
  ],
};

export const trackcmdb = {
  label: "Products",
  screens: {
    title: ["A look inside"],
    items: [
      {
        image: "trackcmdb-propose",
        title: "Add, remove and edit rows",
        text: "Work in the register as in a spreadsheet. New rows show in green, removed ones in red and changed values in amber, and they go for review together as one edit request.",
        alt: "TrackCMDB's asset register with changes not yet sent: a new camera added, one removed and two edited, listed in a panel beside the register as an edit request ready to submit.",
      },
      {
        image: "trackcmdb-request",
        title: "Changes signed off",
        text: "A reviewer sees every value before and after, then approves or rejects the request. Nothing reaches the register unseen.",
        alt: "An edit request in TrackCMDB: the southbound jet fans moved from firmware 4.2.1 to 4.3.0 and configuration revision C to D, pending review.",
      },
      {
        image: "trackcmdb-compare",
        title: "Compare every version, track every change",
        text: "Pick any two versions to see every row added, removed or changed between them, with a full audit on every cell.",
        alt: "TrackCMDB comparing versions 02 and 03 of the asset register: a row created, rows updated and a row deleted, each changed cell with its old and new value.",
      },
      {
        image: "trackcmdb-audit",
        title: "Every change on the record",
        text: "The audit log keeps who changed what and when, with the value before and after. Any change can be rolled back.",
        alt: "TrackCMDB's audit log: each change to the asset register with its time, the asset, the user and the old and new value, and a button to roll it back.",
      },
    ],
  },
  capabilities: [
    {
      title: "Fits the project",
      body: "Each project defines its own tables and fields: an asset register, an IO list, a cable schedule or anything else it needs to control. It adds more whenever it needs them, with no software change.",
    },
    {
      title: "Works like a spreadsheet",
      body: "Edit in the table, change many rows at once, or paste and import from Excel, with values checked as they go in.",
    },
    {
      title: "Every change on the record",
      body: "Who changed what, when, and the value before and after. A change can be rolled back, and the rollback is recorded too.",
    },
    {
      title: "Changes that need sign-off",
      body: "People without edit rights propose a change as one request, applied only once a manager approves it.",
    },
    {
      title: "The right people, the right rows",
      body: "Access can be set down to single rows, and people see only the projects they are assigned to.",
    },
    {
      title: "Versions you can point to",
      body: "Save a table as a version, compare versions and export what changed.",
    },
  ],
};
