// The modules of Aplant: a lede and a few rows of one or two sentences each.
//
//  `phrase`  the short line for the module: the label over its name, on its page and its tile.
//  `rows`    "What it does".
//  `shot`    the screenshot that stands for the module (components/site/Screenshot.jsx).
//  `film`    the animation of the module, by its name in content/films.js, or null.

export const features = [
  {
    slug: "schematics",
    name: "Schematic Builder",
    phrase: "Draw the plant",
    lede: "Build the operator screens yourself and run them live.",
    rows: [
      { title: "Live elements", body: "Colour, text and motion follow live values: a fan turns, a gate moves." },
      { title: "Light on the browser", body: "Animated icons run on CSS, not script, so a screen full of turning fans stays smooth. They stand still for anyone who asks for less motion." },
      { title: "Reusable components", body: "Change a fan, a damper or a sign once, and every screen that uses it follows." },
      { title: "No code", body: "A screen is a page of placed components, each tied to a device. Operators open any device to read it and command it." },
    ],
    shot: {
      screen: "Admin: schematic builder",
      image: "aplant-schematics",
      alt: "Aplant's schematic builder with the emergency schematic of a twin-bore road tunnel open: the drawing tools on the left, the layers on the right, and one jet fan selected with its position and its indicators beside it.",
    },
    film: null,
  },
  {
    slug: "gis",
    name: "GIS",
    phrase: "Put it on the map",
    lede: "See every device and incident where it is, on a live map.",
    rows: [
      { title: "Placed from your configuration", body: "Devices are plotted from their coordinates. Move one by changing a property." },
      { title: "Roads you draw", body: "Draw the mainline, ramps and bridges once, with undo for every edit." },
      { title: "Live for operators", body: "Markers show live status, and an incident appears on the map as soon as it is raised." },
    ],
    shot: {
      screen: "Ops UI: map",
      image: "aplant-gis",
      alt: "Aplant's map of a motorway with every lane signal and message sign where it stands, the left lane closed ahead of an incident marker, and one sign in alarm.",
    },
    film: "where-it-is",
  },
  {
    slug: "alarms",
    name: "Alarms and notifications",
    phrase: "Know first",
    lede: "Raise an alarm from a rule on the data and tell the right user.",
    rows: [
      { title: "Rules, not code", body: "An alarm is a rule over live values. Its severity is set in configuration." },
      { title: "A clear record", body: "Every alarm is active, acknowledged or cleared, with who and when. Search the history and export it." },
      { title: "SMS and Telegram", body: "Alarms reach the on-call list, grouped so a burst of alarms does not become a flood of messages." },
    ],
    shot: {
      screen: "Ops UI: active events",
      image: "aplant-alarms",
      alt: "Aplant's active events: alarms by severity across the tunnel's devices, most still to be acknowledged, and the stopped-vehicle incident acknowledged.",
    },
    film: null,
  },
  {
    slug: "incidents",
    name: "Incidents and response plans",
    phrase: "Respond together",
    lede: "Raise an incident, follow its checklist and set the signs in one controlled action.",
    rows: [
      { title: "Incidents with a checklist", body: "An incident has a place, a type and a checklist, and cannot be closed while a required step is open." },
      { title: "One log", body: "Chat with the road operator, the incident's details and the ticked steps are kept in one log." },
      {
        title: "Response plans",
        body: "A plan sets every sign it needs in one action. If any action would be refused, none is sent.",
      },
      {
        title: "Dynamic plans",
        body: "Worked out on the spot from where the incident is, with a matrix of distances: each sign upstream gets the speed, lane arrow and message for how far it stands from the incident.",
      },
      {
        title: "Preview and end state",
        body: "Before a plan runs, see it on the schematic: what it sets on each sign, and what the field will show once every running plan is taken into account.",
      },
    ],
    shot: {
      screen: "Ops UI: incident",
      image: "aplant-incidents",
      alt: "An open stopped-vehicle incident in Aplant with its workflow half done, the next step to notify the road authority, a chat message from the operator and the incident log.",
    },
    film: "lane-closure",
  },
  {
    slug: "scripting",
    name: "Scripting",
    phrase: "Automate safely",
    lede: "Write small scripts in JavaScript and use their results like any other value.",
    rows: [
      { title: "Sandboxed", body: "Scripts cannot reach the file system or the network, and errors show before you publish." },
      { title: "Results you can use", body: "A script runs when its inputs change or on a timer. Alarms, screens and trends use its results directly." },
      { title: "Safe by design", body: "Each script has its own limits, so one runaway script cannot starve the rest. Every run is recorded." },
    ],
    shot: {
      screen: "Admin UI: script editor",
      image: "aplant-scripting",
      alt: "A jet fan script in Aplant's editor with its inputs and output declared, and a test run that raises the no-feedback flag and logs a warning.",
    },
    film: null,
  },
  {
    slug: "training",
    name: "Training",
    phrase: "Rehearse the bad day",
    lede: "Run a drill on a simulated plant and get a scored report on how the operator did.",
    rows: [
      { title: "Scenarios on a timeline", body: "A scenario sets off events in the simulated plant and puts it back when the run ends." },
      { title: "Expected actions", body: "For each thing the operator should do, set a time window, a weight and the reason it matters." },
      { title: "A scored report", body: "Each action is scored and the run is weighed against a pass mark, so the debrief is about facts." },
    ],
    shot: {
      screen: "Sim UI: run report",
      image: "aplant-training",
      alt: "The report of a jet fan overload drill in Aplant's simulator: both expected actions met inside their target times, scored 100% against a 70% pass mark.",
    },
    film: "rehearse-the-bad-day",
  },
  {
    slug: "ai",
    name: "AI assistant",
    phrase: "Ask the plant",
    lede: "Ask a question in plain language and get an answer from live platform data.",
    rows: [
      { title: "Chat in the Ops UI", body: "Ask about what is happening now or what happened earlier. The answer streams in as it is written." },
      { title: "Read only", body: "It reads alarms, devices, plans and history, and cannot send a command." },
      { title: "Stays on site", body: "The model runs on a host you control, so plant data never leaves your network." },
    ],
    shot: {
      screen: "Ops UI: assistant",
      image: "aplant-ai",
      alt: "The assistant open beside the tunnel schematic in the Ops UI: asked what alarmed in the last hour, it looks up the alarm history, the CO-03 sensor's trend and jet fan JF-07, and answers that CO-03 went above 30 ppm and was acknowledged, while the fan was already running, with the sensor's last hour plotted under the answer against its 30 ppm limit.",
    },
    film: "know-first-then-ask",
  },
  {
    slug: "docs",
    name: "Documentation and API",
    phrase: "Connect without a vendor SDK",
    lede: "A manual for the users who run the plant and an API reference for the integrators who connect to it.",
    rows: [
      { title: "A manual by role", body: "Operators, administrators and trainers each get the chapters for their own work." },
      { title: "The whole API in one place", body: "The API viewer documents every route of the platform." },
      { title: "A standard specification", body: "The API is described in OpenAPI, so an integrator generates a client in their own language, with no vendor SDK." },
    ],
    shot: {
      screen: "Docs UI: API reference",
      image: "aplant-docs",
      alt: "Aplant's API reference open on the scripts routes, with the request to run a script once and an example of its response.",
    },
    film: null,
  },
  {
    slug: "video",
    name: "Video analytics",
    phrase: "Add-on module",
    lede: "Turn camera streams into traffic data and incident events.",
    rows: [
      { title: "Finds and follows", body: "Vehicles, people, bicycles and animals are found and followed across the picture." },
      { title: "Lanes you draw", body: "Draw lanes and zones on the picture and get traffic figures for each lane." },
      { title: "Events out", body: "Choose the events you want, such as a stopped vehicle, a person on the road or smoke, and send them to Aplant or any other system." },
    ],
    shot: {
      screen: "Video analytics: camera view",
      image: "aplant-video",
      alt: "A road camera in the video analytics module: each car boxed with its lane, speed and length, the two lanes drawn with their direction and count line, slow-traffic events with their snapshots, and the last ten seconds of counts and speeds for each lane.",
    },
    film: "eyes-on-the-road",
  },
];

export const featureBySlug = Object.fromEntries(features.map((f) => [f.slug, f]));

/** The words shared by the module pages. */
export const featuresPage = {
  closing: "See Aplant on your plant.",
  rows: { title: ["What it does"] },
  all: "All modules",
};
