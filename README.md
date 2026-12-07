# viraengineering.com.au

Marketing site for Vira Engineering and its three products: Aplant, DRECT and TrackCMDB.

Built with [React Router](https://reactrouter.com) 8 in framework mode (`ssr: false`, `prerender`),
Tailwind CSS 4, TypeScript and [Motion](https://motion.dev). Colours and fonts follow the Vira brand
guideline (Montserrat headings, Inter body, Vira Navy and Amber). Fonts are bundled from
[Fontsource](https://fontsource.org); the site loads nothing from a CDN.

## Setup

You need Node 22 and npm.

```sh
npm install
npm run dev
```

The dev server runs on http://localhost:5173.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm run build` | Prerender every route to static HTML in `build/client/`, then run `scripts/postbuild.mjs`. |
| `npm run preview` | Serve `build/client/` on http://localhost:4173. |
| `npm test` | Unit tests (Vitest). The tests under `tests/unit/build/` read `build/client/`, so run `npm run build` first. |
| `npm run test:e2e` | Browser smoke tests (Playwright). They run against the preview server, so build first. |
| `npm run typecheck` | Generate route types and run `tsc`. |
| `npm run lint` | Run oxlint. |

The first time you run the browser tests, install the browser: `npx playwright install chromium`.

The smoke tests visit every route and check that it renders its heading with no console errors,
that nothing overflows horizontally at phone width, that no heading is left invisible when the
visitor prefers reduced motion, that the 404 sheet renders, that the Aplant sub-navigation marks the
current page, and that the Products menu and the protocol panels work from the keyboard.

## Site map

| URL | Page |
| --- | --- |
| `/` | Vira Engineering home: the path from first requirement to live operation, and the products in that order. |
| `/products` | Products index, Aplant first. |
| `/products/aplant` | Aplant overview. |
| `/products/aplant/platform`, `/products/aplant/platform/integrations`, `/products/aplant/platform/deployment` | Aplant architecture, protocols and deployment. |
| `/products/aplant/features`, `/products/aplant/features/<slug>` | The Aplant modules, one page each. |
| `/products/aplant/licensing` | Aplant licensing. |
| `/products/drect`, `/products/trackcmdb` | Placeholder product pages, served by one route from `PRODUCTS`. |
| `/industries`, `/company`, `/contact`, `/privacy` | Company pages. |

Every `/products/aplant` page shares the layout in `app/routes/products.aplant.tsx`, which adds the
Aplant sub-navigation.

## Where things live

Page copy and structured content are in `app/content/`:

| File | Content |
| --- | --- |
| `site.ts` | Contact address, domain and drawing-sheet details used across the site. |
| `nav.ts` | Header, footer and Aplant sub-navigation. |
| `products.ts` | The three products: copy, capabilities, vignette and hero media. A product marked `isPlaceholder` gets a page at `/products/<slug>` with its capabilities and a TODO block. |
| `features.ts` | The Aplant modules: copy, capability rows, media slots. One page per entry at `/products/aplant/features/<slug>`. |
| `protocols.ts` | The protocol wall on `/products/aplant/platform/integrations`. |
| `industries.ts` | The industries page. |
| `media.ts` | The manifest of every image and video slot (see below). |

Pages are in `app/routes/` (the route table is `app/routes.ts`). Shared pieces are in
`app/components/`: layout (header, footer), UI primitives, diagrams and the small animated
vignettes. Brand SVGs and other bundled assets are in `app/assets/`, and static files served as-is
(favicon, Open Graph image, `CNAME`) are in `public/`.

Animation respects `prefers-reduced-motion` by rendering the final frame. Use the `useStill()` hook
in `app/lib/motion.ts` rather than reading the preference directly.

## Replacing a media placeholder

Every image or video slot on the site is a `MediaPlaceholder` that points at an entry in
`app/content/media.ts`. Each entry has an `id`, a `kind` (`image` or `video`), an aspect `ratio`,
the `page` it appears on, and a `caption` that says what to capture.

To swap a placeholder for real media:

1. Find the entry by its `id` in `app/content/media.ts`. In the default (dev) style the id is
   printed on the placeholder itself, so you can read it straight off the page.
2. Put the file in `app/assets/` (or `public/` for a large video) and import it where the slot is
   rendered, replacing the `MediaPlaceholder` for that `id` with an `<img>` or `<video>` of the
   same aspect ratio. Give images meaningful `alt` text.
3. Remove or update the entry in `media.ts` once nothing refers to it. A test checks that every media
   reference in the content resolves to the manifest.

`VITE_PLACEHOLDER_STYLE` controls how placeholders look:

- unset or `dev`: show the id, ratio and caption, so it is clear what is missing.
- `clean`: hide those details and show only a neutral "Image" or "Video" label. The deploy workflow
  builds with this style.

```sh
VITE_PLACEHOLDER_STYLE=clean npm run build
```

## Deployment

`build/client/` is a static site: every route is prerendered to `<route>/index.html`,
`__spa-fallback.html` is copied to `404.html`, and `scripts/postbuild.mjs` adds `CNAME`,
`robots.txt` and `sitemap.xml`.

`.github/workflows/deploy.yml` deploys it to GitHub Pages on every push to `main`. The workflow:

1. installs dependencies with `npm ci`;
2. builds with `VITE_PLACEHOLDER_STYLE=clean`;
3. runs the unit tests (`npm test`);
4. installs Chromium and runs the browser tests (`npm run test:e2e`);
5. uploads `build/client` and deploys it.

A failing test stops the deploy. Pages is configured to use GitHub Actions as its source, and the
custom domain comes from `public/CNAME`.
