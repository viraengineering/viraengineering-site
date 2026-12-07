// The sectors.
//
//  `line`     the one-line version on the home page
//  `text`     the paragraph on /industries: the problem and what Aplant does about it
//  `drawing`  a key of components/site/drawings.js (the plant drawings)
//  `image`    a key of content/media.json, for the entry on /industries
//  `modules`  slugs of features.js: "Modules that matter here"

export const sectors = [
  {
    id: "road-tunnels",
    name: "Road tunnels",
    drawing: "tunnel",
    image: "tunnel-portal",
    alt: "The entrance of a road tunnel at dusk, seen from above the carriageway: two lanes run into it and a speed sign hangs above each",
    position: "50% 70%",
    line: "Ventilation, lighting, signs and emergency equipment, watched and worked from one console.",
    text: "A tunnel control room watches ventilation, lighting, signs and emergency equipment from many vendors, and has to act in minutes. Aplant brings all of it into one console, raises alarms from rules and sets the signs in one action, and operators rehearse the same drills on a simulated plant.",
    modules: ["schematics", "alarms", "incidents", "training", "video"],
  },
  {
    id: "motorways",
    name: "Motorways",
    drawing: "gantry",
    image: "motorway",
    alt: "Motorway at night under a gantry of variable speed signs",
    position: "50% 55%",
    line: "Speed, message and lane-control signs that change together, in order, with a record afterwards.",
    text: "Speed, message and lane-control signs along many kilometres have to change together, in the right order, and be checked afterwards. Aplant drives them through queues that decide by priority, works out a plan from a location and an action, and can detect a stopped vehicle from a camera.",
    modules: ["gis", "incidents", "alarms", "video", "ai"],
  },
  {
    id: "water",
    name: "Water",
    drawing: "dam",
    image: "water-plant",
    alt: "The circular settling tank of a water treatment plant at dusk, its walkway leading to the drive at the centre, a pump house beyond",
    position: "50% 50%",
    line: "Collects from the PLCs and telemetry you already run, keeps a history and raises alarms from rules on the data.",
    text: "Pump stations, reservoirs and treatment sites report through a mix of PLCs and telemetry. Aplant collects from what you already run, keeps the history, raises alarms from rules and tells the right people when a site stops reporting.",
    modules: ["schematics", "alarms", "scripting", "gis", "docs"],
  },
  {
    id: "power",
    name: "Power",
    drawing: "substation",
    image: "substation",
    alt: "Electrical substation at sunset",
    position: "50% 50%",
    line: "Continuous monitoring of substations and a clear record of what alarmed and who acknowledged it.",
    text: "Substations need continuous monitoring and a clear record of what alarmed and who acknowledged it. Aplant reads protection and metering equipment, shows its state on a schematic and a map, and audits every command.",
    modules: ["schematics", "alarms", "gis", "scripting", "ai"],
  },
];

export const sectorById = Object.fromEntries(sectors.map((s) => [s.id, s]));

export const industriesPage = {
  title: "Industries",
  description: "Where Aplant is used: road tunnels, motorways, water and power, what it does in each, and which modules matter.",
  closing: "Tell us about your plant.",
  cover: {
    label: "Industries",
    lines: ["Built for assets", "that cannot stop"],
    lede: "Aplant runs road tunnels and motorways, where it also controls the signs, and monitors water and power sites.",
    image: "dam",
    alt: "A concrete dam at dusk, water pouring through the spillway beneath its lit crest",
    focus: "50% 50%",
    focusSmall: "50% 50%",
  },
  modules: "Modules that matter here",
  // The rows of the home page.
  band: { title: "What Aplant does in each sector" },
};
