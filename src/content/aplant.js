// Aplant: the overview, the platform page and licensing. The modules are in features.js.

/**
 * Whether the licensing page is linked. While false it is linked from nowhere and asks search
 * engines to stay away; when true the link appears in the footer and on the overview.
 */
export const licensingLinked = false;

// ---------------------------------------------------------------------------
// Overview (/products/aplant)
// ---------------------------------------------------------------------------

/** The pinned tunnel scene (components/site/Hero.jsx). */
export const hero = {
  label: "Aplant by Vira Engineering",
  title: ["The operations platform", "for the infrastructure", "people rely on every day"],
  lede: "Aplant collects, alarms, controls and explains across tunnels, motorways, water and power.",
  secondary: { to: "/products/aplant/platform", label: "See the platform" },
  // Shown while the visitor scrolls through the pinned scene.
  second: ["One decision.", "Every sign, signal", "and fan follows."],
  states: ["Scroll to run a response plan", "Response plan running", "Speed limit set to 40", "Lane 2 closed. Plan complete"],
  tags: {
    speed: { label: "Speed limit", value: "40 km/h" },
    lane: { label: "Lane 2", value: "Closed" },
    fans: { label: "Jet fans", value: "Boost" },
  },
  note: "Illustrative scene",
  description: "Illustration: as the page scrolls, a response plan runs in a road tunnel. The speed signs change from 80 to 40 and lane 2 is closed.",
};

// The overview: the films, the modules, the tunnel demo and how it is built. Its cover is the
// product's own (products.js), as on the pages of DRECT and TrackCMDB.

export const overview = {
  title: "Aplant",
  description: "Aplant is the operations platform for tunnels, motorways, water and power: it collects, alarms, controls and explains.",
  closing: "See Aplant on your plant.",
  label: "Products",
  // The tablet beside the screenshot of the cover (components/site/EventsTablet.jsx): an illustration
  // of the events of the Ops UI as a list.
  tablet: {
    alt: "Illustration: Aplant's active events as a list on a tablet, each with its severity, its device, its time and whether it has been acknowledged.",
    title: "Active events",
    unack: "5 unack",
    live: "LIVE",
    clock: "22:21",
    search: "Search tag, device, name, type, state...",
    count: "7 events",
    events: [
      { name: "Display Time-out Error", device: "L-MWY-0230-S", type: "Alarm", severity: "S3", acked: false, time: "22:21:24" },
      { name: "Facility Switch Override", device: "T-MWY-0160-S", type: "Alarm", severity: "S4", acked: false, time: "22:19:10" },
      { name: "Stationary Vehicle", type: "Incident", severity: "S3", acked: true, time: "22:18:17" },
      { name: "Video Loss", device: "C-MWY-0170-S", type: "Alarm", severity: "S2", acked: false, time: "22:16:15" },
      { name: "Main Processor Communications", device: "T-MWY-0020-N", type: "Alarm", severity: "S1", acked: false, time: "22:13:46" },
      { name: "Battery Low", device: "T-MWY-0090-N", type: "Alarm", severity: "S3", acked: false, time: "22:13:42" },
      { name: "Mimic State Error", device: "E-MWY-130-N", type: "Alarm", severity: "S3", acked: true, time: "22:09:47" },
    ],
  },
  // The animations, in a player with the list beside it (components/site/FilmGallery.jsx).
  atWork: {
    title: ["Aplant at work"],
    text: "Short animations of Aplant in use. Pick one to play it.",
    films: ["lane-closure", "follow-one-event", "where-it-is", "know-first-then-ask", "rehearse-the-bad-day", "eyes-on-the-road"],
    // The link under the player, to the page the film belongs to.
    more: "More about",
  },
  modules: {
    title: ["What it does"],
    text: "Draw the plant, alarm on it, respond to it and rehearse it. Open a module to see how it works.",
  },
  built: {
    title: ["How it is built"],
    text: "Data rises from the field through drivers into Aplant and on to the consoles. Commands travel back down.",
    caption: "Section through the platform",
    notes: [
      {
        title: "Proven foundations",
        body: "Aplant is built on open-source tools that run in companies worldwide, so faults are found and fixed fast.",
      },
      {
        title: "Ready for roads and tunnels",
        body: "Alarms, incidents, response plans and sign control come out of the box.",
      },
      {
        title: "Easy to connect",
        body: "Operators configure it without programming, and integrators work from a standard OpenAPI specification.",
      },
    ],
    link: "See the platform",
    licensing: "How licensing works",
  },
};

/** The interactive tunnel (components/site/DemoSection.jsx), on the overview. */
export const demo = {
  title: ["When something happens", "in the tunnel, the operator", "makes one decision."],
  lede: "Reduce the speed limit, close a lane or run a full response plan from one place. Every sign, signal and fan follows, and every step is confirmed and logged.",
};

/**
 * The architecture, from the top down, as it is drawn. `summary` is the overview's short form; `boxes`
 * the full figure of the platform page, where `band` names a layer when it differs from `name`.
 * `writes: false` marks the one driver that only reads: commands come down from the Ops, Admin and
 * Sim consoles through Aplant and the five other drivers.
 */
export const layers = [
  {
    id: "consoles",
    name: "Consoles",
    summary: "Ops, Admin, Sim and Docs.",
    boxes: [
      { name: "Ops UI", body: "The operator console. Schematics, alarms, incidents and control." },
      { name: "Admin UI", body: "The configuration console. Data sources, tags, rules and users." },
      { name: "Sim UI", body: "The training console. Run scenarios against simulated plant." },
      { name: "Docs UI", body: "The manual and API reference." },
    ],
  },
  {
    id: "platform",
    name: "Aplant",
    band: "Platform",
    summary: "Collects, alarms, controls and explains.",
    boxes: [{ name: "Aplant", body: "Collects, alarms, controls and explains. Between your plant and your consoles." }],
  },
  {
    id: "drivers",
    name: "Drivers",
    summary: "One driver per protocol.",
    boxes: [
      { name: "Siemens S7", body: "S7comm-plus with symbolic addressing. Reads and writes." },
      { name: "OPC UA", body: "Monitored-item subscriptions. Reads and writes." },
      { name: "Modbus TCP", body: "Planned register blocks. Reads and writes." },
      { name: "SNMP", body: "Polls managed equipment by OID. Read only.", writes: false },
      { name: "gRPC", body: "Server-stream subscriptions. Reads and writes." },
      { name: "TSI-SP-003", body: "Roadside sign controllers over TCP. Reads and writes." },
    ],
  },
  {
    id: "field",
    name: "Field",
    summary: "PLCs, sign controllers and managed equipment.",
    boxes: [{ name: "Field devices", body: "PLCs, sign controllers and managed equipment. The plant itself." }],
  },
];

/** The words of the architecture figure that are not boxes: the rails beside it and the name of its list. */
export const layersFigure = {
  up: "Data",
  down: "Commands",
  list: "The layers, from the consoles down to the field",
};

export const observability = {
  name: "Observability",
  boxes: [
    { name: "OpenTelemetry", body: "Metrics and logs through one shared instrumentation." },
    { name: "Prometheus", body: "Scrapes and stores metrics." },
    { name: "VictoriaLogs", body: "The log store for the platform." },
  ],
};

// ---------------------------------------------------------------------------
// The platform page: architecture, integrations, deployment and security on one page.
// `cover` feeds PageHero.
// ---------------------------------------------------------------------------

export const platform = {
  title: "Aplant platform",
  description: "How Aplant is built, what it connects to and how it runs: drivers for field devices, one platform, web consoles, deployment and security.",
  closing: "See Aplant on your plant.",
  cover: {
    label: "Platform",
    lines: ["From field device", "to operator screen"],
    lede: "How Aplant is built, what it connects to and how it runs.",
    image: "control-room",
    alt: "Two operators in a control room facing a wall of tunnel camera feeds",
    focus: "50% 40%",
    focusSmall: "30% 40%",
  },
  architecture: {
    title: ["The architecture"],
    text: "Read it from the bottom. Data rises from the field and commands travel back down.",
  },
  // The animation that follows one event up the architecture and its commands back down.
  film: "follow-one-event",
  // Cells under the architecture drawing.
  principles: {
    items: [
      { title: "Nothing lost on a restart", body: "A reading is kept as soon as it arrives, so restarting part of the platform loses nothing." },
      { title: "History that only grows", body: "History is never rewritten, so it is still there, unchanged, when you review an incident." },
      { title: "Changes without a restart", body: "New devices, tags and alarm rules apply across the platform in place." },
    ],
  },
  integrations: {
    title: ["Integrations"],
    text: "Each protocol has its own driver. A new protocol is a new driver, and the rest of the platform does not change. Open one to see what it does.",
    facts: ["What it reads", "What it writes", "How it is configured", "Simulator"],
    protocols: [
      {
        id: "s7",
        name: "Siemens S7",
        summary: "S7comm-plus with symbolic addressing. Reads and writes.",
        reads: "Polls tags by symbolic name, so no data block number or byte offset appears in configuration.",
        writes: "Writes arrive as commands and the result is reported back.",
        configured: "In the Admin UI, add a data source for each PLC, then give each tag its symbolic address.",
        simulator: "None bundled. Use a bench PLC, or practise on the OPC UA training simulator.",
      },
      {
        id: "opcua",
        name: "OPC UA",
        summary: "Subscriptions to monitored items, with writeback.",
        reads: "Subscribes to every readable tag by node id, and follows configuration changes without a restart.",
        writes: "Writes go back to the node and report their outcome.",
        configured: "In the Admin UI, add a data source with its endpoint, then give each tag a node id.",
        simulator: "Ships with the training simulator, which behaves like a soft PLC.",
      },
      {
        id: "modbus",
        name: "Modbus TCP",
        summary: "Register blocks polled over TCP or RTU-over-TCP, with writes.",
        reads: "Groups register addresses into read blocks and polls them on a set interval.",
        writes: "Writes arrive as commands and are sent to the device.",
        configured: "In the Admin UI, add a data source for each device, then give each tag a register address.",
        simulator: "The training simulator includes a Modbus slave for testing.",
      },
      {
        id: "tsi-sp-003",
        name: "TSI-SP-003",
        summary: "The roadside sign protocol, for TMS, ISLUS and VMS signs, with queued commands.",
        reads: "Keeps a session open to each sign controller and publishes its status, faults included.",
        writes: "Sends requests directly, or through a queue for each sign that decides by priority.",
        configured: "In the Admin UI, add a data source for each controller, then describe its signs.",
        simulator: "Ships with the platform and hosts every sign family.",
      },
      {
        id: "snmp",
        name: "SNMP",
        summary: "Polls managed equipment and rolls its status into the platform.",
        reads: "Polls OIDs on a schedule over SNMP v1, v2c or v3.",
        writes: "Read only.",
        configured: "In the Admin UI, add a data source for each device, then give each tag an OID.",
        simulator: "None bundled. Test against the device or any SNMP agent.",
      },
      {
        id: "grpc",
        name: "gRPC",
        summary: "Server-stream subscriptions, with the proto definition kept with the data source.",
        reads: "Subscribes to the server streams the data source describes.",
        writes: "Writes arrive as commands and are sent as calls to the server.",
        configured: "In the Admin UI, add a data source and paste the proto text into it. No code generation.",
        simulator: "None bundled. Point a data source at your own server or a test stub.",
      },
    ],
  },
  deployment: {
    title: ["Deployment"],
    text: "The same code runs at the size the site needs, and ships as container images.",
    items: [
      { title: "Full stack", body: "Everything, with metrics and logs, and a status page for operators." },
      { title: "Reduced host", body: "Acquisition, alarms and commands with the Admin and Ops consoles, for a smaller site." },
      { title: "Single process", body: "Everything except video analytics and metrics, in one process on one database server." },
    ],
  },
  security: {
    title: ["Security"],
    items: [
      { title: "Every request checked", body: "Access is by signed token, checked inside the platform as well as at its edge." },
      { title: "Nothing to steal in the browser", body: "The browser holds only a session cookie that page scripts cannot read." },
      { title: "Permission for each command", body: "Roles and fine-grained permissions decide who may send which command, down to its priority." },
      { title: "One audit log", body: "Commands, interlock decisions, configuration and account changes are kept in one log." },
    ],
    evidence: {
      title: "An evidence pack",
      body: "Security evidence gathered in-house, ahead of external assessment. It is not a certificate: those come only from accredited third parties.",
      items: [
        "A threat model, by zone and conduit",
        "IEC 62443 gap analysis and requirement traceability",
        "A draft ISO 27001 statement of applicability",
        "A software bill of materials and reproducible scanner runs",
      ],
      confirm: true,
    },
  },
};

export const licensing = {
  title: "Aplant licensing",
  description:
    "Aplant is built on commercially usable open source: every component was licence-reviewed for commercial use, and the conditions that apply are summarised here.",
  closing: "Talk to us about licensing.",
  label: "Licensing",
  lines: ["Built on commercially", "usable open source"],
  lede: "Every component of Aplant was licence-reviewed for commercial use, and what the product is built on is mostly permissive open source.",
  review: {
    title: ["What the", "review found"],
    text: "The review covered the software packages and the container images, and recorded the licence and its conditions for each.",
    items: [
      {
        title: "Permissive where it counts",
        body: "The libraries that Aplant builds on are, with few exceptions, under permissive licences such as MIT, Apache-2.0 and BSD. The main obligation is to keep each notice with the software.",
      },
      {
        title: "Conditions are recorded",
        body: "A few components, mostly infrastructure services, carry conditions of their own, such as limits on modifying them or reselling them as a service. The review records each one, and Aplant uses those components unmodified.",
      },
      {
        title: "Checked per version",
        body: "Licences can change between versions. The review is an engineering review, not legal advice, and should be checked again against the exact versions delivered to a site.",
      },
    ],
  },
  cost: {
    title: ["What it means", "for cost"],
    text: "The open-source components bring no per-seat, per-server or per-tag fees of the kind that proprietary historians charge. The review concluded that Aplant can be sold and deployed as a commercial product.",
  },
};
