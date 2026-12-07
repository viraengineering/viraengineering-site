// The company pages: Services, Company, Contact and Privacy.

export const companyPage = {
  title: "Company",
  description: "Vira Engineering designs and delivers control and monitoring systems for road tunnels, motorways, water and power.",
  closing: "Talk to us about your site.",
  label: "Company",
  lines: ["Vira Engineering"],
  lede: "We design and deliver control and monitoring systems for road tunnels, motorways, water and power, and build the software that runs them. We sell no hardware, so we recommend what fits your asset.",
  monogram: { title: "VA monogram setting out", scale: "Scale: NTS" },
  actions: [
    { to: "/services", label: "Our services" },
    { to: "/products", label: "Our products" },
  ],
  // The principles (`principles` below) on a navy band.
  approach: { title: ["How we work"] },
};

/**
 * The engineering services page (/services): the cover, the services as one list in words, and the
 * logos of the certifications.
 */
export const servicesPage = {
  title: "Engineering services",
  description:
    "Vira Engineering takes a control and monitoring system from the concept of the project to its completion: requirements and their traceability, a full quality system, design, factory and site acceptance testing, and the testing of every device.",
  closing: "Tell us about your project.",
  cover: {
    label: "Services",
    lines: ["Engineering services,", "from concept to completion"],
    lede: "Our engineers take control and monitoring systems for power systems, water facilities, road tunnels and motorways from concept to handover: setting up processes, requirements, design, configuration management, testing and commissioning. We deliver each project through a mix of custom, project-specific code, such as PLC code, and ready-made software configured to the project's needs: the same software tools we offer to deliver a project, control its assets and run it once it is live.",
    // The photograph with a screen on the laptop. The plain one is `field-cabinet`.
    image: "field-cabinet-aplant",
    alt: "Engineer at an open equipment cabinet in a road tunnel, with Aplant's tunnel overview on the laptop",
    focus: "55% 40%",
    focusSmall: "62% 40%",
    actions: [
      { to: "/contact", label: "Talk to us" },
      { to: "/projects", label: "See our projects" },
    ],
  },
  // The head of the list.
  what: {
    title: ["Engineering,", "kept simple."],
    text: "Our products began as tools we needed on our own projects, and we still deliver our projects with them. What we offer you is what we work with every day.",
    link: { to: "/products", label: "See our products" },
  },
  // The band of the home page that leads here.
  band: {
    title: ["Our services"],
    text: "Our engineers can also do the work with you. We take a control and monitoring system from the first concept to handover: we write the requirements, design the system, test it in the factory and on site, train your operators and stay to support it.",
  },
};

// The services, in the order of a project. On the services page each is a ruled row, `title` and
// `text`, with no picture; on the home page, `title` and `short` in a cell.
export const services = [
  {
    title: "Processes and requirements",
    short: "Every requirement traced to its proof.",
    text: "We set up the processes and the quality system the project runs on, capture the requirements at the concept, and trace each one through design and testing to the evidence that closes it.",
  },
  {
    title: "Engineering and system design",
    short: "Every device decided before it is installed.",
    text: "We work through every IO list with the device suppliers and decide how each device is operated, alarmed and linked to the rest, then design the control system around it.",
  },
  {
    title: "Software and PLC code",
    short: "Custom code where it is needed, ready-made software where it fits.",
    text: "We deliver each project through a mix of custom, project-specific code, such as PLC code, and ready-made software configured to the project's needs.",
  },
  {
    title: "Configuration management",
    short: "Every version and setting under control.",
    text: "We keep every device, its software version and its configuration under control through the project, so that what is on site is what was designed and tested, and every change is recorded.",
  },
  {
    title: "Testing and commissioning",
    short: "FAT before it ships, every device proven on site.",
    text: "Factory acceptance tests (FAT) prove the system before it ships. On site we test every device, signal and response plan through site acceptance (SAT), in the tunnel, at the roadside and in the plant room, until the system is proven and handed over.",
  },
  {
    title: "Training and support",
    short: "Your operators trained, a named engineer for years.",
    text: "Short, practical training built around your own procedures, on the system your operators will run. After handover, long-term agreements with a named engineer who knows your site, with software updates and security patches.",
  },
];

// The certifications, on the services page.
export const certified = {
  title: ["Certified engineers"],
  text: "Our engineers are certified in control systems and in the platforms your project runs on.",
  // The carousel on the services page. The files are in /public/logos; `w` and `h` are the viewBox,
  // `size` the height in rem, set so that they weigh alike.
  logos: [
    { name: "Genetec", file: "genetec", w: 99.77, h: 18.63, size: 1.6 },
    { name: "Siemens", file: "siemens", w: 195.72, h: 31.14, size: 1.7 },
    { name: "AVEVA", file: "aveva", w: 153.9, h: 35.2, size: 1.9 },
    { name: "Rockwell Automation", file: "rockwell", w: 500, h: 132.65, size: 3.1 },
    { name: "Cisco", file: "cisco", w: 216, h: 113.85, size: 3.4 },
  ],
};

// The projects, as cards on their own page, linked from the header. `place` is the project's name,
// `location` the city or region and the country. `shots` play in a carousel.
export const projectsPage = {
  title: "Projects",
  description: "Projects by Vira Engineering on live infrastructure: what our engineers and our software do on site.",
  label: "Projects",
  lines: ["Our projects"],
  lede: "What our engineers and our software do on live infrastructure.",
  closing: "Tell us about your project.",
};

export const projects = [
  {
    slug: "western-harbour-tunnel",
    title: "Standalone ventilation SCADA",
    place: "Western Harbour Tunnel",
    location: "Sydney, Australia",
    text: "Aplant runs the tunnel's ventilation as a standalone SCADA while the project's own control system is built and tested. Every jet fan is monitored without a break, with more than 500 samples a second recorded from all of its devices, kept in a time-series database with continuous aggregation for fast retrieval.",
    scope: [
      { title: "Temporary ventilation", body: "The fans are operated from Aplant while the permanent system is still under test." },
      { title: "Commissioning support", body: "Every device event recorded and logged as each device is commissioned." },
      { title: "Ventilation testing", body: "The PLC's ventilation algorithm verified against a simulated tunnel, hardware in the loop." },
      { title: "Active monitoring", body: "In the hands of the commissioning team, who watch the tunnel through it." },
    ],
    facts: [
      { value: "500+", label: "samples a second" },
      { value: "43 million", label: "samples a day" },
    ],
    shots: [
      {
        screen: "Aplant: the tunnel schematic",
        image: "project-wht-schematic",
        alt: "Aplant's schematic of the tunnel's mainline bores and ramps with every jet fan in place, and the details of reversible jet fan JF-07A beside it: its location and ventilation segment, its interlocks clear and its permissives, none active.",
      },
      {
        screen: "Aplant: tag trends",
        image: "project-jet-fans",
        alt: "Aplant's tag trends over five days: the motor bearing vibration of two jet fans, each line with its band of minimum and maximum, in 3-minute buckets, with the series and the first rows of data below.",
      },
    ],
  },
  {
    slug: "warkworth-to-te-hana",
    title: "Requirements, traceability and defects",
    place: "Warkworth to Te Hana",
    location: "Auckland region, New Zealand",
    text: "DRECT is the project's tool for requirements, traceability and defects: every requirement traced to the test that proves it, and every defect followed to closure. The requirements come from the contract and NZTA's ITS standards.",
    scope: [
      { title: "Contract", body: "The base agreement and its schedules: 25 documents, 1,107 pages, about 10,500 clauses." },
      { title: "Standards", body: "NZTA's ITS standards and specifications: 44 documents, 1,482 pages, about 8,500 clauses." },
    ],
    facts: [
      { value: "69", label: "documents" },
      { value: "2,589", label: "pages" },
      { value: "19,000", label: "clauses (about)" },
    ],
    shots: [
      {
        screen: "DRECT: a system requirement",
        image: "drect-requirement",
        alt: "DRECT showing a tunnel system requirement, with its source standard and clause, its status, and its RFI and variation references.",
      },
    ],
  },
];

// On the Company page, on a navy band.
export const principles = [
  { title: "Australia and New Zealand", body: "Projects for state road authorities and tier 1 contractors." },
  { title: "On site", body: "We commission what we design, in the tunnel and at the roadside." },
  { title: "Long term", body: "Support agreements with a named engineer, measured in years." },
  { title: "Independent", body: "No hardware to sell, so we recommend what fits your asset." },
];

export const contactPage = {
  title: "Contact",
  description: "Request a demo of a Vira Engineering product, or ask us a question about your project.",
  label: "Contact",
  lines: ["Request a demo"],
  lede: "Tell us about your project and what you would like to see.",
  form: {
    title: "Your request",
    fields: {
      name: "Your name",
      organisation: "Organisation",
      email: "Email",
      product: "Product",
      message: "Message",
    },
    productPrompt: "Choose a product",
    products: ["DRECT", "TrackCMDB", "Aplant", "Not sure"],
    send: "Send request",
    // The subject of the email the form writes.
    subject: "Demo request",
    privacy: "We use these details to reply to you.",
    privacyLink: "See our privacy policy.",
    errors: {
      name: "Enter your name.",
      email: "Enter your email address.",
      emailFormat: "Enter an email address like name@organisation.com.",
      message: "Tell us briefly what you would like to see.",
    },
    done: {
      label: "Email ready",
      title: "Your request is ready to send.",
      body: "Your email program has opened with your request written out. Send it from there, and an engineer will reply within two working days.",
      back: "Back to the home page",
    },
  },
  direct: {
    title: "Prefer to write yourself?",
    body: "You can always write to us directly at",
  },
};

export const privacyPage = {
  title: "Privacy policy",
  description: "How Vira Engineering collects, uses, stores and protects personal information, and how to reach us about it.",
  label: "Legal",
  lines: ["Privacy policy"],
  lede: "How we collect, use and protect personal information, and how to reach us about it.",
  updated: "Last updated 4 December 2026",
  sections: [
    {
      title: "Who we are",
      body: [
        "This website is run by VIRA Engineering Pty Ltd (\"Vira Engineering\", \"we\", \"us\"). We design and deliver control and monitoring systems for infrastructure, and the software that runs them.",
        "We handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988, and, for people in New Zealand, the Privacy Act 2020. For any question about this policy, write to info@viraengineering.com.au.",
      ],
    },
    {
      title: "What we collect",
      body: [
        "When you send the demo request form, we receive your name, organisation, email address, the product you are interested in, if you choose one, and your message. When you write to us or work with us, we keep the contact details and correspondence that come with it.",
        "Like any website, the servers that deliver this site record technical information about each visit, such as the IP address, browser type, the page requested and the time, to keep the site running and secure.",
        "We do not ask for sensitive information, and we ask you not to send it to us.",
      ],
    },
    {
      title: "How we collect it",
      body: [
        "Directly from you: through the form, by email, by phone and in meetings. Occasionally, a colleague or a client of yours passes on your business contact details so that we can work with you on a project. We do not buy contact lists.",
      ],
    },
    {
      title: "How we use it",
      body: [
        "To answer your enquiry, arrange and follow up a demo, deliver the products and services you ask for, manage our relationship with you and your organisation, keep this website secure, and meet our legal obligations.",
        "We send you news or offers only if you have asked for them, and you can ask us to stop at any time.",
      ],
    },
    {
      title: "Who we share it with",
      body: [
        "We do not sell or rent personal information. We share it only with the people and companies who help us run the business, such as the providers who host this website and our email, and our professional advisers, each of whom must keep it confidential and use it only for us. We also disclose it where the law requires.",
      ],
    },
    {
      title: "Where it is stored",
      body: [
        "Information is stored electronically with our hosting, database and email providers. Some of these may hold it on servers outside Australia. When that happens, we take reasonable steps to make sure the information is protected to the standard of the Australian Privacy Principles.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies and analytics",
      body: [
        "This website does not use analytics, advertising or tracking cookies, and does not follow you across other sites. Its fonts, images and animations are served from the site itself, so visiting it does not send your details to anyone else.",
      ],
    },
    {
      title: "How we protect it",
      body: [
        "We take reasonable steps to protect personal information from misuse, interference, loss, and unauthorised access, change or disclosure. Access is limited to the people who need it for their work.",
        "We keep personal information only as long as we need it for the purposes above or as the law requires, and then delete it or remove what identifies you.",
      ],
    },
    {
      title: "Access and correction",
      body: [
        "You can ask what personal information we hold about you, and ask us to correct it or delete it, by writing to info@viraengineering.com.au. We will reply within a reasonable time, normally within 30 days, and there is no charge for asking.",
      ],
    },
    {
      title: "Complaints",
      body: [
        "If you think we have mishandled your personal information, write to info@viraengineering.com.au and tell us what happened. We will look into it and reply in writing, normally within 30 days.",
        "If you are not satisfied with our reply, you can complain to the Office of the Australian Information Commissioner or, in New Zealand, to the Office of the Privacy Commissioner.",
      ],
      links: [
        { label: "Office of the Australian Information Commissioner", href: "https://www.oaic.gov.au/" },
        { label: "Office of the Privacy Commissioner (New Zealand)", href: "https://www.privacy.org.nz/" },
      ],
    },
    {
      title: "Changes to this policy",
      body: ["We may update this policy from time to time. The date at the top shows when it last changed."],
    },
  ],
};
