#!/usr/bin/env node
// Turns the rendered picture of the tunnel into the files the website serves
// and records them in src/content/media.json, next to the photographs.
//
//   node scripts/render-tunnel.js --w=1920 --spp=160 --out=/tmp/tunnel-camera.png
//   node scripts/tunnel-media.js /tmp/tunnel-camera.png
//
// Needs sharp, which arrives with the build tools of this project.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const NAME = "tunnel-camera";
const WIDTHS = [1920, 1440, 960, 640];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = process.argv[2];
if (!source) {
  console.error("usage: node scripts/tunnel-media.js <picture.png>");
  process.exit(1);
}

const manifestPath = path.join(root, "src/content/media.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const { width, height } = await sharp(source).metadata();
const entry = { w: width, h: height, sizes: [] };

for (const w of WIDTHS.filter((v) => v <= width)) {
  const file = `${NAME}-${w}.webp`;
  const target = path.join(root, "public/media", file);
  await sharp(source).resize({ width: w }).webp({ quality: 92, effort: 6, smartSubsample: true }).toFile(target);
  entry.sizes.push({ w, src: `/media/${file}`, bytes: fs.statSync(target).size });
}

// The blurred stand-in shown while the picture loads, and the colour behind it.
const tiny = await sharp(source).resize({ width: 24 }).blur(1).webp({ quality: 40 }).toBuffer();
entry.lqip = `data:image/webp;base64,${tiny.toString("base64")}`;
const stats = await sharp(source).resize(8, 8, { fit: "fill" }).stats();
entry.color = `#${stats.channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, "0")).join("")}`;

manifest[NAME] = entry;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
console.log(NAME, `${width}x${height}`, entry.sizes.map((s) => `${s.w}: ${Math.round(s.bytes / 1024)} kB`).join(", "), entry.color);
