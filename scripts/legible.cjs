#!/usr/bin/env node
// How legible white words are over a photograph: it hides the words,
// reads the pixels behind each line and gives the 95th and 99th percentile of contrast against
// white. The floor is 4.5:1 at p95.
//
//   node scripts/legible.cjs <path> <selector of the text blocks> [WxH,WxH,...] [extra CSS]
//   node scripts/legible.cjs /products/aplant/platform "main h1, main p.text-note" 360x640,768x1024,1440x900
//
// It reads the running site (BASE, http://localhost:5173 by default). Playwright is not a
// dependency of the site: run it where Playwright and sharp are installed, for example
// NODE_PATH=/tmp/pw/node_modules node scripts/legible.cjs ...
/* global process, console, document, NodeFilter -- Node, and the page it reads */
const { chromium } = require("playwright");
const sharp = require("sharp");

const BASE = process.env.BASE || "http://localhost:5173";
const [path, sel, sizesArg, cssArg] = process.argv.slice(2);
if (!path || !sel) {
  console.error("Usage: node scripts/legible.cjs <path> <selector> [WxH,...] [extra CSS]");
  process.exit(2);
}
const SIZES = (sizesArg || "360x640,360x720,375x667,390x664,393x740,412x800,430x740,360x780")
  .split(",")
  .map((s) => s.split("x").map(Number));
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2600); // the cover has arrived
    if (cssArg) await page.addStyleTag({ content: cssArg });

    // The box of each line of text (client rects of its text), merged per line.
    const boxes = await page.evaluate((sel) => {
      const out = [];
      for (const el of document.querySelectorAll(sel)) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const rects = [];
        while (walker.nextNode()) {
          const t = walker.currentNode;
          if (!t.textContent.trim()) continue;
          const r = document.createRange();
          r.selectNodeContents(t);
          for (const b of r.getClientRects()) if (b.width > 2 && b.height > 2) rects.push({ x: b.left, y: b.top, w: b.width, h: b.height });
        }
        const lines = [];
        for (const r of rects.sort((a, b) => a.y - b.y || a.x - b.x)) {
          const l = lines.find((q) => Math.abs(q.y - r.y) < 4);
          if (l) {
            const x2 = Math.max(l.x + l.w, r.x + r.w);
            l.x = Math.min(l.x, r.x);
            l.w = x2 - l.x;
            l.h = Math.max(l.h, r.h);
          } else lines.push({ ...r });
        }
        const name = el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.split(" ")[0] : "");
        lines.forEach((l, i) => out.push({ name: `${name}#${i}`, text: el.textContent.trim().slice(0, 18), ...l }));
      }
      return out;
    }, sel);

    // Hide the words (and the boxes of links and buttons), then read what is behind them.
    await page.addStyleTag({
      content: `${sel}, ${sel} * { color: transparent !important; text-shadow: none !important; } ${sel} a, ${sel} button { background: transparent !important; border-color: transparent !important; } ${sel} svg { opacity: 0 !important; }`,
    });
    await page.waitForTimeout(150);
    const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });

    const rows = [];
    for (const b of boxes) {
      const x0 = Math.max(0, Math.floor(b.x));
      const y0 = Math.max(0, Math.floor(b.y));
      const x1 = Math.min(info.width, Math.ceil(b.x + b.w));
      const y1 = Math.min(info.height, Math.ceil(b.y + b.h));
      const L = [];
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const i = (y * info.width + x) * info.channels;
          L.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
        }
      if (!L.length) continue;
      L.sort((a, b) => a - b);
      const p95 = L[Math.floor(L.length * 0.95)];
      const p99 = L[Math.floor(L.length * 0.99)];
      rows.push(`${b.name.padEnd(16)} y${String(Math.round(b.y)).padStart(4)} "${b.text}" p95 ${(1.05 / (p95 + 0.05)).toFixed(1)}:1 p99 ${(1.05 / (p99 + 0.05)).toFixed(1)}:1`);
    }
    console.log(`== ${w}x${h}`);
    console.log(rows.join("\n"));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
