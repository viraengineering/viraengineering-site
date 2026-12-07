#!/usr/bin/env node
// Draws the picture that link previews show for the site (public/og.jpg,
// 1200 x 630): the official logo in its own colours on a white bar, as the
// header of the site shows it, then the tagline and the section bar of the site
// (the company's field and its region) over the photograph of the home page.
//
//   PLAYWRIGHT_FROM=/path/to/a/folder/with/node_modules node scripts/og.js
//
// The words come from src/content/site.js and the logo from the brand's own
// outlines (src/components/site/logo-paths.js), so this is run again whenever
// either changes. It needs sharp, which arrives with the build tools of this
// project, and Playwright with its Chromium, which is not a dependency of the
// site: PLAYWRIGHT_FROM says where one is installed.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { WORDMARK } from "../src/components/site/logo-paths.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = process.env.PLAYWRIGHT_FROM ? pathToFileURL(path.join(path.resolve(process.env.PLAYWRIGHT_FROM), "x.js")).href : import.meta.url;
const { chromium } = createRequire(from)("playwright");

// The copy file imports nothing, so its text can be read without the app's module aliases.
const site = fs.readFileSync(path.join(root, "src/content/site.js"), "utf8");
const said = (key) => {
  const found = site.match(new RegExp(`\\b${key}:\\s*"([^"]+)"`));
  if (!found) throw new Error(`no "${key}" in src/content/site.js`);
  return found[1];
};
const tagline = said("tagline");
const field = said("field");
const region = said("region");

// The tagline in two lines of about the same length, broken between words.
const words = tagline.split(" ");
let cut = 1;
for (let i = 1; i < words.length; i += 1) {
  const gap = (k) => Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
  if (gap(i) < gap(cut)) cut = i;
}
const lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];

const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString("base64")}`;
// The colours of the logo (.logo-ink, .logo-navy, .logo-amber in src/index.css). It is never shown in white.
const TONE = { ink: "#181818", navy: "#0c2c47", amber: "#da9b2b" };
const logo = WORDMARK.paths.map((p) => `<path d="${p.d}" fill="${TONE[p.tone]}"${p.rule ? ` fill-rule="${p.rule}"` : ""}/>`).join("");
const safe = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const html = `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face { font-family: "Host Grotesk"; font-weight: 300 800; src: url("${data("public/fonts/host-grotesk-latin.woff2", "font/woff2")}") format("woff2"); }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; }
  body { position: relative; overflow: hidden; background: #041423; color: #fff; font-family: "Host Grotesk", sans-serif; -webkit-font-smoothing: antialiased; }
  /* The photograph of the home cover, framed on the two engineers as the cover frames it (focus in site.js). */
  .photo { position: absolute; inset: 150px 0 0; width: 100%; height: 480px; object-fit: cover; object-position: 75% 25%; }
  /* The same navy shades the site lays over its covers, heavier on the side of the text. */
  .shade { position: absolute; inset: 150px 0 0; background: linear-gradient(90deg, rgba(4, 20, 35, 0.9) 0%, rgba(4, 20, 35, 0.72) 46%, rgba(4, 20, 35, 0.3) 100%), linear-gradient(180deg, rgba(4, 20, 35, 0.35) 0%, rgba(4, 20, 35, 0) 34%, rgba(4, 20, 35, 0.55) 100%); }
  .top { position: absolute; inset: 0 0 auto; height: 150px; background: #fff; }
  .logo { position: absolute; left: 72px; top: 36px; height: 78px; width: auto; }
  /* As wide as the tagline, so the bar and its rule end where the words do, short of the two engineers. */
  .foot { position: absolute; left: 72px; bottom: 66px; width: fit-content; }
  .bar { display: flex; justify-content: space-between; gap: 48px; align-items: baseline; border-top: 1px solid rgba(255, 255, 255, 0.55); padding-top: 16px; font-size: 22px; font-weight: 500; line-height: 1.2; }
  .bar span:last-child { font-weight: 400; opacity: 0.75; }
  h1 { margin-top: 30px; font-size: 76px; font-weight: 300; line-height: 1.02; letter-spacing: -0.03em; }
  h1 span { display: block; white-space: nowrap; }
</style>
<img class="photo" src="${data("public/media/commissioning-1920.webp", "image/webp")}" alt="">
<div class="shade"></div>
<div class="top"><svg class="logo" viewBox="${WORDMARK.viewBox}">${logo}</svg></div>
<div class="foot">
  <div class="bar"><span>${safe(field)}</span><span>${safe(region)}</span></div>
  <h1>${lines.map((line) => `<span>${safe(line)}</span>`).join("")}</h1>
</div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const wide = await page.evaluate(() => Math.max(...Array.from(document.querySelectorAll("h1 span"), (el) => el.getBoundingClientRect().right)));
if (wide > 1128) throw new Error(`the tagline runs to ${Math.round(wide)}px of 1128: shorten it or make the type smaller`);
const png = await page.screenshot({ type: "png" });
await browser.close();

const target = path.join(root, "public/og.jpg");
await sharp(png).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(target);
console.log(`public/og.jpg  ${fs.statSync(target).size} bytes  "${lines.join(" / ")}"`);
