import { balloon, circle, compose, greek, padlock, path, record, rect, stack, tick, triangle } from "./kit";

// DRECT. The product drawing: a requirement tree traced through a test to its result (amber), with a
// defect, a change, a task board and the project sheets. Balloons 1 to 4 key it to the four groups of
// "What it does" (products.js): Requirements, Assurance, Delivery, Running it.

/** A row of the requirement tree. */
const row = (x, y, w) => record(x, y, w, 16);

/** One step of a test: a box, ticked, and its words. */
const step = (x, y, w) => rect("o", x, y - 2.5, 5, 5) + tick("o", x, y - 2.5, 5) + greek([[x + 9, y, w]]);

const product = ({ balloons }) =>
  compose(
    [
      // The requirement tree: system, derived and subsystem requirements.
      row(16, 20, 96),
      row(30, 44, 82),
      row(44, 68, 68),
      row(44, 92, 68),
      row(30, 116, 82),
      row(44, 140, 68),
      path("t", "M23 52V124H30M37 76H44M37 132V148H44"),
      // A test case: its steps, each passed.
      rect("o w", 150, 78, 74, 44),
      greek([[156, 85, 40]], "o"),
      path("t", "M150 90H224"),
      step(156, 97, 44),
      step(156, 105, 36),
      step(156, 113, 40),
      // A defect found by the test, and the change it raised.
      path("d", "M170 122V136M196 148H204"),
      rect("o w", 150, 136, 46, 24),
      path("o", "M157 148l5-5 5 5-5 5z"),
      greek([
        [171, 145.5, 18],
        [171, 150.5, 12],
      ]),
      rect("o w", 204, 136, 46, 24),
      triangle("o", 209, 152.5, 10),
      greek([
        [224, 145.5, 18],
        [224, 150.5, 12],
      ]),
      // The work: a board of three columns.
      rect("o", 246, 20, 60, 44),
      greek([[251, 26, 26]], "o"),
      path("t", "M246 31H306M266 31V64M286 31V64"),
      rect("o w", 250, 35, 12, 6),
      rect("o w", 250, 44, 12, 6),
      rect("o w", 270, 35, 12, 6),
      rect("o w", 290, 35, 12, 6),
      rect("o w", 290, 44, 12, 6),
      rect("o w", 290, 53, 12, 6),
      // Several projects in one installation, each kept apart, behind a sign-in.
      stack(254, 148, 40, 28, 3, 5),
      greek([
        [259, 156, 24],
        [259, 161, 30],
        [259, 166, 18],
      ]),
      padlock(299, 168, 9),
      // The traceable line, from the system requirement to the result of the test.
      path("a", "M23 36V52H30M37 60V100H44M112 100H150M224 100H231"),
      circle("a w", 240, 100, 9),
      tick("a", 236, 96, 8),
    ],
    balloons,
    [balloon(1, 134, 34, 112, 28), balloon(2, 187, 64, 187, 78), balloon(3, 230, 42, 246, 42), balloon(4, 236, 186, 254, 176)]
  );

// "Nothing changes silently.": four frames of one automation that would change the three children of
// a parent. The tree stays put from frame to frame; the amber is what happens in each step. View box
// 160 by 120, one for the four frames, centred on the ink of all four (it ran 19.4 units from the left
// and 9.4 from the right, where the last frame's history reaches; 13.9 from the top, 19.4 from the foot).
const STEP_BOX = "5 -2.75 160 120";
const CHILDREN = [42, 64, 86];

const tree = (children) => record(20, 14, 120, 16) + path("t", "M28 30V93M28 49H36M28 71H36M28 93H36") + children;

/** A child record; `check` as in record(). */
const child = (y, options = {}) => record(36, y, 76, 14, options);

/** What the automation would write into a child: a dashed box beside it, not yet true. */
const proposal = (y, cls = "d") => path(cls, `M112 ${y + 7}H124`) + rect(cls, 124, y + 2, 22, 10);

const steps = {
  // It shows every change it would make.
  preview: () => tree(CHILDREN.map((y) => child(y) + proposal(y, "ad")).join("")),
  // A person chooses the rows it may touch: two of three.
  select: () => tree(CHILDREN.map((y, i) => child(y, { check: i < 2 ? "a" : false }) + proposal(y)).join("")),
  // The first is written, the second is being written, the third was not chosen and is left as it was.
  run: () =>
    tree(
      child(CHILDREN[0]) +
        tick("o", 120, CHILDREN[0] + 4, 6) +
        child(CHILDREN[1], { cls: "a w" }) +
        path("a", `M142 ${CHILDREN[1] + 7}H114M118 ${CHILDREN[1] + 4}L114 ${CHILDREN[1] + 7}L118 ${CHILDREN[1] + 10}`) +
        child(CHILDREN[2])
    ),
  // Each record it touched keeps a history entry: the history beside them, the new entry of each level
  // with its record and the older ones under it.
  record: () =>
    tree(CHILDREN.map((y) => child(y)).join("")) +
    rect("o w", 120, 42, 30, 44) +
    path("a", `M112 ${CHILDREN[0] + 7}H120M112 ${CHILDREN[1] + 7}H120`) +
    greek(
      CHILDREN.slice(0, 2).map((y) => [125, y + 7, 20]),
      "a"
    ) +
    greek(
      CHILDREN.slice(0, 2).flatMap((y) => [
        [125, y + 12, 14],
        [125, y + 17, 17],
      ])
    ),
};

const TITLES = {
  preview: "An automation shows, dashed beside each of three child records, the change it would make",
  select: "A person ticks two of the three proposed changes",
  run: "The first chosen record has been written, the second is being written, and the third, not chosen, is left as it was",
  record: "Each record that was written gains an entry in its history",
};

export const drect = {
  drect: {
    title: "Drawing of a requirement traced from the system level down to a passed test, beside a defect, a change, a task board and three project sheets",
    // Centred by its ink: bare it ran 15.5 units from the left, 11.4 from the right, 19.8 from the top and
    // 23.5 from the foot; its balloons reach down to 5.8 from the foot, so the cover has its own frame.
    viewBox: "2 -2 320 200",
    balloonBox: "2 7 320 200",
    draw: product,
  },
  ...Object.fromEntries(Object.entries(steps).map(([key, draw]) => [`drect-${key}`, { title: TITLES[key], viewBox: STEP_BOX, draw }])),
};
