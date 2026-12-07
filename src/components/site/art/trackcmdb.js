import { balloon, circle, cloud, compose, greek, padlock, path, rect, stack, tick, triangle } from "./kit";

// TrackCMDB. The product drawing: a register with one changed cell (amber, in a revision cloud), the
// edit request that carries it, the versions it is published in and the sign-in in front of it.
// Balloons 1 to 4 key it to the four groups of "What it does" (products.js): Data, Governance,
// Publication, Access.

const COLS = [16, 60, 104, 150, 196];
const ROWS = [44, 64, 84, 104, 124, 144, 164];
const WIDTHS = [
  [26, 30, 18, 24],
  [20, 24, 26, 16],
  [28, 18, 22, 28],
  [16, 28, 20, 22],
  [24, 20, 28, 18],
  [22, 26, 16, 26],
];

const register = () =>
  rect("o w", 16, 30, 180, 134) +
  path("o", "M16 44H196") +
  path("t", `${ROWS.slice(1, -1).map((y) => `M16 ${y}H196`).join("")}${COLS.slice(1, -1).map((x) => `M${x} 30V164`).join("")}`) +
  greek(
    COLS.slice(0, -1).map((x, i) => [x + 6, 37, [20, 24, 22, 26][i]]),
    "o"
  ) +
  greek(WIDTHS.flatMap((widths, r) => widths.map((w, c) => [COLS[c] + 6, ROWS[r] + 10, w])));

const product = ({ balloons }) =>
  compose(
    [
      register(),
      // The edit request: a row added, a cell changed, a row removed; approved by someone else.
      rect("o w", 216, 30, 88, 66),
      greek([[222, 37, 40]], "o"),
      path("t", "M216 44H304"),
      path("o", "M222 52h6M225 49v6"),
      rect("o", 222, 59.5, 6, 5),
      path("o", "M222 72h6"),
      greek([
        [234, 52, 44],
        [234, 62, 52],
        [234, 72, 36],
      ]),
      circle("o", 290, 84, 7),
      tick("o", 286, 80, 8),
      // Publication: saved versions of the register, one behind another.
      stack(216, 126, 54, 38, 3, 6),
      path("t", "M216 136H270M234 136V164M252 136V164"),
      greek(
        [
          [220, 131, 10],
          [238, 131, 10],
          [256, 131, 10],
        ],
        "o"
      ),
      // Access: one sign-in in front of it all.
      padlock(290, 152, 12),
      // The one changed cell, its revision cloud and the revision triangle.
      cloud("a", 101, 81, 52, 26, 4),
      triangle("a", 201, 98, 10),
    ],
    balloons,
    [balloon(1, 38, 15, 38, 30), balloon(2, 260, 15, 260, 30), balloon(3, 204, 182, 216, 164), balloon(4, 306, 182, 299, 162)]
  );

// "Changes go through review.": four frames of one edit request. The register stays put from frame to
// frame with the request beside it; the amber is what happens in each step. View box 160 by 120, one for
// the four frames, centred on their ink (it ran 11.1 units from the left, 9.4 from the right, 20 from the
// top and 23.3 from the foot).
const STEP_BOX = "0.85 -1.65 160 120";

/** The rows of the two edits: cells in the last column of the register, and their lines on the request at the same height. */
const EDITS = [32, 64];

/** A small register: 3 columns, 4 rows. The two edited cells are left for each frame to fill. */
const grid = () =>
  rect("o w", 12, 20, 96, 76) +
  path("o", "M12 32H108") +
  path("t", "M12 48H108M12 64H108M12 80H108M44 20V96M76 20V96") +
  greek(
    [
      [17, 26, 18],
      [49, 26, 20],
      [81, 26, 16],
    ],
    "o"
  ) +
  greek([
    [17, 40, 20],
    [49, 40, 16],
    [17, 56, 14],
    [49, 56, 18],
    [81, 56, 20],
    [17, 72, 18],
    [49, 72, 20],
    [17, 88, 16],
    [49, 88, 18],
    [81, 88, 20],
  ]);

/** The two edited cells: their words in `ink`, and a frame inside each drawn with `frame` (none if empty). */
const edits = (frame, ink) => EDITS.map((y) => (frame ? rect(frame, 78, y + 2, 28, 12) : "") + greek([[82, y + 8, 18]], ink)).join("");

/**
 * The request beside the register: a line for each edit, on its row, and the title block of a drawing,
 * signed by its author on the left and ticked by its reviewer on the right (`checked`, none if empty).
 */
const request = (ink, checked) =>
  rect("o w", 120, 20, 30, 76) +
  greek([[124, 26, 14]], "o") +
  path("t", "M120 32H150") +
  greek(
    EDITS.map((y) => [124, y + 8, 20]),
    ink
  ) +
  path("o", "M120 82H150") +
  path("t", "M135 82V96") +
  greek([[123, 89, 9]], "o") +
  (checked ? tick(checked, 138.5, 85, 8) : "");

/** The audit trail, where the request stood: the newest entry first. */
const trail = () =>
  rect("o w", 120, 20, 30, 76) +
  greek([[124, 26, 14]], "o") +
  path("t", "M120 32H150M120 48H150M120 64H150M120 80H150") +
  greek(
    [
      [124, 38, 20],
      [124, 42.5, 13],
    ],
    "a"
  ) +
  greek([
    [124, 54, 20],
    [124, 58.5, 12],
    [124, 70, 18],
    [124, 74.5, 14],
    [124, 86, 20],
    [124, 90.5, 11],
  ]);

const steps = {
  // Edits are staged in the table and sent as one request.
  propose: () => grid() + edits("ad", "a") + path("ad", "M108 40H120M108 72H120") + request("a"),
  // A manager or project administrator who is not the author decides.
  review: () => grid() + edits("d", "t") + request("t", "a"),
  // Each cell is checked against the value the author saw, then written.
  apply: () => grid() + edits("a w", "a") + EDITS.map((y) => path("o", `M111 ${y + 6.5}h6M111 ${y + 9.5}h6`)).join("") + request("t", "o"),
  // The change, its author and its reviewer stay in the audit trail.
  record: () => grid() + edits("", "t") + trail(),
};

const TITLES = {
  propose: "Two edits are staged in a register, drawn dashed, and listed on one request beside it",
  review: "Someone other than the author ticks the reviewer's box in the title block of the request",
  apply: "Each edited cell is checked against the value its author saw, then written",
  record: "The change becomes the newest entry of the audit trail, where the request stood",
};

export const trackcmdb = {
  trackcmdb: {
    title: "Drawing of a register with one changed cell marked by a revision cloud, the edit request that carries it, saved versions and a sign-in",
    // Centred by its ink: bare it ran 30 units from the top and 35.5 from the foot; its balloons reach to
    // 5.8 from the right, so the cover has its own frame.
    viewBox: "0 -2.75 320 200",
    balloonBox: "4.75 -1.5 320 200",
    draw: product,
  },
  ...Object.fromEntries(Object.entries(steps).map(([key, draw]) => [`trackcmdb-${key}`, { title: TITLES[key], viewBox: STEP_BOX, draw }])),
};
