#!/usr/bin/env node
// Writes public/sitemap.xml and public/robots.txt: every page of the site that is linked and may be
// indexed, at the address of the live site (SITE_URL in src/lib/seo.js), in the order of the site map.
// Each address ends in a slash, as GitHub Pages serves it (pageUrl in src/lib/seo.js).
// Run it again when a page is added or removed, or when Licensing is linked
// (`licensingLinked` in src/content/aplant.js):
//
//   node scripts/sitemap.js
//
// While the site is a draft (`draft` in src/content/site.js) every page asks search engines not to
// index it, so the sitemap only starts to count once the site is published as final. robots.txt lets
// crawlers in either way: a page they cannot fetch is a page whose "noindex" they cannot read.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const find = (file, pattern, what) => {
  const found = read(file).match(pattern);
  if (!found) throw new Error(`no ${what} in ${file}`);
  return found[1];
};

const site = find("src/lib/seo.js", /SITE_URL = "([^"]+)"/, "SITE_URL");
const licensing = find("src/content/aplant.js", /export const licensingLinked = (true|false);/, "licensingLinked") === "true";
const slugs = [...read("src/content/features.js").matchAll(/^ {4}slug: "([a-z-]+)",$/gm)].map((m) => m[1]);
if (slugs.length !== 9) throw new Error(`expected the nine modules in src/content/features.js, found ${slugs.length}`);

const paths = [
  "/",
  "/products",
  "/products/aplant",
  "/products/aplant/platform",
  ...slugs.map((slug) => `/products/aplant/features/${slug}`),
  ...(licensing ? ["/products/aplant/licensing"] : []),
  "/products/drect",
  "/products/trackcmdb",
  "/services",
  "/projects",
  "/industries",
  "/company",
  "/contact",
  "/privacy",
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${site}${p === "/" ? p : `${p}/`}</loc></url>`).join("\n")}
</urlset>
`;
const robots = `User-agent: *
Allow: /

Sitemap: ${site}/sitemap.xml
`;

fs.writeFileSync(path.join(root, "public/sitemap.xml"), xml);
fs.writeFileSync(path.join(root, "public/robots.txt"), robots);
console.log(`public/sitemap.xml  ${paths.length} pages${licensing ? "" : " (Licensing left out: not linked yet)"}`);
console.log("public/robots.txt");
