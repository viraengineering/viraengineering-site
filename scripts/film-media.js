#!/usr/bin/env node
// Records a film in src/content/media.json under `film-<name>`: the still the page shows until the
// visitor plays it, and the video files it plays.
//
//   node scripts/film-media.js lane-closure /tmp/frames/lane-closure/00578.png
//
// The videos come first, in public/films: <name>-1280.mp4 and <name>-1920.mp4 (H.264, which every current
// browser plays), and <name>-1280.webm (VP9, for the few without H.264). The still is one frame of the film.
// A name that is already in the manifest is replaced, files included. Needs sharp, which arrives with
// the build tools of this project.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const WIDTHS = [1920, 1280, 800, 480];
// The files of a film, with the type a browser is asked about before one is chosen (H.264 High at
// level 4.2, VP9 profile 0). The WebM may be missing; the two MP4s may not.
const VIDEOS = [
  { w: 1280, ext: "mp4", type: 'video/mp4; codecs="avc1.64002A"', needed: true },
  { w: 1920, ext: "mp4", type: 'video/mp4; codecs="avc1.64002A"', needed: true },
  { w: 1280, ext: "webm", type: 'video/webm; codecs="vp9"', needed: false },
];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [name, still] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(name || "") || !still) {
  console.error("usage: node scripts/film-media.js <name-in-kebab-case> <still.png>");
  process.exit(1);
}

const key = `film-${name}`;
const manifestPath = path.join(root, "src/content/media.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

const video = [];
for (const { w, ext, type, needed } of VIDEOS) {
  const src = `/films/${name}-${w}.${ext}`;
  const file = path.join(root, "public", src);
  if (!fs.existsSync(file)) {
    if (!needed) continue;
    console.error(`missing ${path.relative(root, file)}: encode the video first`);
    process.exit(1);
  }
  video.push({ w, src, type, bytes: fs.statSync(file).size });
}

const { width, height } = await sharp(still).metadata();
const entry = { w: width, h: height, sizes: [] };

for (const old of manifest[key]?.sizes ?? []) {
  fs.rmSync(path.join(root, "public", old.src), { force: true });
}

// A still of software is mostly flat colour and small type: a higher quality than a photograph's
// keeps the type sharp and still costs little.
for (const w of WIDTHS.filter((v) => v <= width)) {
  const file = `${key}-${w}.webp`;
  const target = path.join(root, "public/media", file);
  await sharp(still).removeAlpha().resize({ width: w }).webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(target);
  entry.sizes.push({ w, src: `/media/${file}`, bytes: fs.statSync(target).size });
}

const tiny = await sharp(still).removeAlpha().resize({ width: 24 }).blur(1).webp({ quality: 40 }).toBuffer();
entry.lqip = `data:image/webp;base64,${tiny.toString("base64")}`;
const stats = await sharp(still).removeAlpha().resize(8, 8, { fit: "fill" }).stats();
entry.color = `#${stats.channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, "0")).join("")}`;
entry.video = video;

manifest[key] = entry;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
const kb = (n) => `${Math.round(n / 1024)} kB`;
console.log(key, `${width}x${height}`, entry.sizes.map((s) => `${s.w}: ${kb(s.bytes)}`).join(", "), "|", video.map((v) => `${v.w} ${v.src.split(".").pop()}: ${kb(v.bytes)}`).join(", "), entry.color);
