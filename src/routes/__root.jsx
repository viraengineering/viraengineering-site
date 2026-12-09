import { useEffect, useRef, useState } from "react";
import { HeadContent, Outlet, Scripts, createRootRoute, useMatches, useRouterState } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { ClosingBanner, Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { company, draft, notFound } from "@/content/site";
import { SITE_URL } from "@/lib/seo";
import appCss from "@/index.css?url";

// Each route sets its own title and description (lib/seo.js); these are what a page without one shows.
const TITLE = company.name;

// The site token of Cloudflare Web Analytics. It is public: every page sends it with each visit.
const CF_ANALYTICS_TOKEN = "4db1f12ca96e477aa33fad18b203a109";

// Runs in the head, before anything is painted:
//  1. marks that scripts run, so what waits for the scroll can start hidden without a flash;
//  2. marks every photograph when it has loaded (or failed), so it can fade in over its placeholder.
//     `load` does not bubble, so it is caught on the way down.
const BOOT =
  "document.documentElement.classList.add('js');" +
  "(function(){function m(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.hasAttribute('data-fade'))t.setAttribute('data-loaded','')}" +
  "document.addEventListener('load',m,true);document.addEventListener('error',m,true)})();";

/**
 * True when the address has no page: a route that has no such sheet (its match is "notFound"),
 * or no route at all (the router marks the match that shows the 404, here the root, `_notFound`).
 */
const isLost = (matches = []) => matches.some((m) => m.status === "notFound" || m._notFound);

export const Route = createRootRoute({
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      // A page that was not found says so in the tab, where a route would have put its own title.
      { title: isLost(matches) ? `${notFound.title} | ${company.name}` : TITLE },
      { name: "description", content: company.description },
      { name: "theme-color", content: "#071C30" },
      // Kept out of search engines while `draft` is set (content/site.js).
      ...(draft ? [{ name: "robots", content: "noindex, nofollow" }] : []),
      { property: "og:site_name", content: company.name },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: company.description },
      { property: "og:image", content: `${SITE_URL}/og.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preload", href: "/fonts/host-grotesk-latin.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
    scripts: [
      // Counts visits without cookies (Privacy, "Cookies and analytics"). Left out of `npm run dev`.
      ...(import.meta.env.PROD
        ? [{ src: "https://static.cloudflareinsights.com/beacon.min.js", defer: true, "data-cf-beacon": JSON.stringify({ token: CF_ANALYTICS_TOKEN }) }]
        : []),
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: company.name,
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/favicon.svg`,
          email: company.email,
          description: company.description,
          areaServed: ["Australia", "New Zealand"],
        }),
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

/**
 * Says the name of the new page to a screen reader. Changing page here does not
 * reload the document, so nothing else would tell its user that the page changed.
 */
function Announcer() {
  const [name, setName] = useState("");
  useEffect(() => {
    let last = document.title;
    const watch = new MutationObserver(() => {
      if (document.title === last) return;
      last = document.title;
      setName(last);
    });
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, []);
  return (
    <p role="status" className="sr-only">
      {name}
    </p>
  );
}

/**
 * A link to a place on another page, like /company#services. The
 * router scrolls to the place as soon as the page is rendered, and what stands
 * above it can still settle after that: a late stylesheet, a font, a picture.
 * For a second the place is kept where it belongs, unless the reader has
 * already taken the scroll. A jump inside the page is left to the browser.
 */
function useHeldPlace() {
  // The location once its page is on screen: `location` alone changes while the old page still shows.
  const pathname = useRouterState({ select: (s) => s.resolvedLocation?.pathname });
  const hash = useRouterState({ select: (s) => s.resolvedLocation?.hash });
  const page = useRef(null);
  useEffect(() => {
    if (pathname === undefined) return undefined;
    const arrived = page.current !== pathname;
    page.current = pathname;
    if (!hash || !arrived) return undefined;
    const taken = ["wheel", "touchstart", "pointerdown", "keydown"];
    const until = performance.now() + 1000;
    let frame = 0;
    const letGo = () => {
      cancelAnimationFrame(frame);
      taken.forEach((name) => window.removeEventListener(name, letGo));
    };
    const hold = () => {
      if (performance.now() > until) {
        letGo();
        return;
      }
      frame = requestAnimationFrame(hold);
      const place = document.getElementById(hash);
      if (!place) return;
      const want = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(place).scrollMarginTop) || 0);
      if (Math.abs(place.getBoundingClientRect().top - want) > 1) place.scrollIntoView({ behavior: "instant" });
    };
    taken.forEach((name) => window.addEventListener(name, letGo, { passive: true }));
    frame = requestAnimationFrame(hold);
    return letGo;
  }, [pathname, hash]);
}

/**
 * The line of the closing banner, from `staticData.closing` of the deepest route that has one.
 * None on a page that was not found, and none where no route sets it (Contact, Privacy).
 */
function useClosing() {
  const matches = useMatches();
  if (isLost(matches)) return null;
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const closing = matches[i].staticData?.closing;
    if (closing) return closing;
  }
  return null;
}

function RootComponent() {
  const closing = useClosing();
  useHeldPlace();

  // Tells the stylesheet that scroll reveals are now driven by the app (see index.css).
  useEffect(() => {
    document.documentElement.dataset.hydrated = "1";
  }, []);

  // A link to the page we are already on has nowhere to go: it takes the page back to its top.
  // It is caught on the way down and cancelled, so the router does not put the page back where it was.
  // A link to a place on this page that the address already names is no change to the router either
  // (a second click on "See our products"): it is scrolled to here.
  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.origin !== window.location.origin) return;
      const here = window.location;
      if (link.pathname !== here.pathname || link.search !== here.search) return;
      if (link.hash) {
        const target = link.hash === here.hash && document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView();
        return;
      }
      if (here.hash) return;
      event.preventDefault();
      window.scrollTo({ top: 0 });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <>
      <a
        id="skip"
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-white focus:px-5 focus:py-3 focus:text-body-s focus:font-medium focus:text-navy focus:outline focus:outline-2 focus:outline-offset-0 focus:outline-navy"
      >
        Skip to content
      </a>
      <Header />
      {/* Everything behind the header and its menu. The menu makes it inert while it is open (Header.jsx). */}
      <div id="page">
        <main id="main">
          <Outlet />
        </main>
        {closing && <ClosingBanner title={closing} />}
        <Footer />
      </div>
      <Toaster />
      <Announcer />
    </>
  );
}

function RootDocument({ children }) {
  return (
    <html lang="en-AU" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <HeadContent />
      </head>
      <body id="top" data-react-root="true">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
