#!/usr/bin/env node
// Where each line drawing on a page is painted, against its frame: every
// drawing sits centred in its `viewBox`. It shoots each drawing once plotted, finds the pixels that
// differ from the background and gives the margins left, right, top and bottom in viewBox units.
// Clipped hatching counts only where it shows, which getBBox() cannot tell.
//
//   node scripts/ink.cjs <path> [path...]
//   node scripts/ink.cjs / /products/aplant/platform/integrations
//
// To centre a drawing whose top and bottom margins differ, move its viewBox down by (top - bottom) / 2.
// It reads the running site (BASE, http://localhost:5173 by default). Playwright is not a dependency
// of the site: run it where Playwright and sharp are installed, for example
// NODE_PATH=/tmp/pw/node_modules node scripts/ink.cjs ...
/* global process, console, document -- Node, and the page it reads */
const { chromium } = require("playwright");
const sharp = require("sharp");

const BASE = process.env.BASE || "http://localhost:5173";

async function margins(handle) {
  const frame = await handle.evaluate((svg) => {
    const vb = svg.viewBox.baseVal;
    return { label: (svg.getAttribute("aria-label") || "(decorative)").slice(0, 48), vb: [vb.x, vb.y, vb.width, vb.height] };
  });
  const { data, info } = await sharp(await handle.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const background = [data[0], data[1], data[2]];
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const o = (y * info.width + x) * 3;
      const d = Math.abs(data[o] - background[0]) + Math.abs(data[o + 1] - background[1]) + Math.abs(data[o + 2] - background[2]);
      if (d > 24) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  const unit = frame.vb[2] / info.width;
  const r = (v) => Math.round(v * unit * 10) / 10;
  return `${frame.label.padEnd(48)} viewBox ${frame.vb.join(" ")}  L${r(left)} R${r(info.width - 1 - right)} T${r(top)} B${r(info.height - 1 - bottom)}`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const path of process.argv.slice(2)) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    console.log(path);
    const count = await page.evaluate(() => document.querySelectorAll("main .plot svg").length);
    for (let i = 0; i < count; i++) {
      const handle = (await page.$$("main .plot svg"))[i];
      await handle.scrollIntoViewIfNeeded();
      // Plotting takes at most about 1.1 s after the drawing comes on screen.
      await page.waitForTimeout(1500);
      console.log("  " + (await margins(handle)));
    }
  }
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
