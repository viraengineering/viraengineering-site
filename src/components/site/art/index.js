// The drawings of the software, gathered here by name. One file per product, and one for the nine
// modules of Aplant (features.js), drawn with the pieces of kit.js. They share the classes of the
// plant drawings (drawings.js, and .plot in index.css) and add `k` for a numbered balloon. A drawing
// is an object:
//
//   title    its accessible name
//   viewBox  optional, "0 0 320 200" by default; set so the drawing sits centred by its ink
//   balloonBox  optional, the frame when the balloons are drawn: they add ink of their own, so a
//            drawing centred bare can be off centre with them
//   draw({ balloons, id })  the inside of the <svg>. `balloons` asks for the numbers that key the
//            drawing to the rows of words beside it; `id` prefixes clip ids, so two copies on one
//            page do not share them.

import { aplant } from "./aplant";
import { drect } from "./drect";
import { featureArt } from "./features";
import { trackcmdb } from "./trackcmdb";

export const ART = { ...aplant, ...drect, ...trackcmdb, ...featureArt };
