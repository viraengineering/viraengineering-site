#!/usr/bin/env node
// Turns one photograph into the files the website serves and records it in
// src/content/media.json under the name the pages ask for.
//
//   node scripts/photo-media.js /tmp/portal.png tunnel-portal
//
// A name that is already in the manifest is replaced, files included.
// Needs sharp, which arrives with the build tools of this project.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const WIDTHS = [1920, 1280, 800, 480];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [source, name] = process.argv.slice(2);
if (!source || !/^[a-z0-9-]+$/.test(name || "")) {
  console.error("usage: node scripts/photo-media.js <picture.png> <name-in-kebab-case>");
  process.exit(1);
}

const media = path.join(root, "public/media");
const manifestPath = path.join(root, "src/content/media.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const { width, height } = await sharp(source).metadata();
const entry = { w: width, h: height, sizes: [] };

// The files of the photograph this one replaces go first, whatever their widths were.
for (const old of manifest[name]?.sizes ?? []) {
  fs.rmSync(path.join(root, "public", old.src), { force: true });
}

for (const w of WIDTHS.filter((v) => v <= width)) {
  const file = `${name}-${w}.webp`;
  const target = path.join(media, file);
  await sharp(source).removeAlpha().resize({ width: w }).webp({ quality: 76, effort: 5, smartSubsample: true }).toFile(target);
  entry.sizes.push({ w, src: `/media/${file}`, bytes: fs.statSync(target).size });
}

// The blurred stand-in shown while the picture loads, and the colour behind it.
const tiny = await sharp(source).removeAlpha().resize({ width: 24 }).blur(1).webp({ quality: 40 }).toBuffer();
entry.lqip = `data:image/webp;base64,${tiny.toString("base64")}`;
const stats = await sharp(source).removeAlpha().resize(8, 8, { fit: "fill" }).stats();
entry.color = `#${stats.channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, "0")).join("")}`;

manifest[name] = entry;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
console.log(name, `${width}x${height}`, entry.sizes.map((s) => `${s.w}: ${Math.round(s.bytes / 1024)} kB`).join(", "), entry.color);
