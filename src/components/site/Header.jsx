import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { products } from "@/content/products";
import { company, cta, nav } from "@/content/site";
import { Logo } from "./Logo";
import { Arrow, Button, cx } from "./ui";

/** The Products dropdown cross-fades in 200 ms. */
const SHEET = "transition-[opacity,visibility] duration-200 ease-entrance";

const within = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

/**
 * The Products dropdown, from 1024 px: a small white panel that hangs from the bar under its
 * button, a row per product with the stage of a project it serves, then all products. It is a
 * disclosure, not a menu: it sits in the page right after its button, so the keyboard reaches it
 * in order. Its top meets the foot of the bar wherever the button sits in it.
 */
function ProductsSheet({ open, onPick }) {
  const row = "group/row flex items-center justify-between gap-6 px-5 py-3.5 transition-colors duration-normal ease-entrance hover:bg-mist focus-visible:-outline-offset-4";
  return (
    <div
      id="products-sheet"
      inert={!open}
      style={{ "--focus-ring": "#0b2842" }}
      className={cx(
        "absolute -left-5 top-[calc(50%+var(--bar-h)/2-1px)] z-10 w-[19rem] border border-navy/15 bg-white text-navy",
        SHEET,
        open ? "visible opacity-100" : "invisible opacity-0"
      )}
    >
      <ul>
        {products.map((product) => (
          <li key={product.slug} className="border-b border-navy/12">
            <Link to={product.to} onClick={onPick} className={row}>
              <span className="text-body font-medium">{product.name}</span>
              <span className="text-body-s text-meta">{product.stage}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/products" activeOptions={{ exact: true }} onClick={onPick} className={cx(row, "text-body-s")}>
        All products
        <Arrow className="size-3.5 text-navy/45 transition-[transform,color] duration-normal ease-entrance group-hover/row:translate-x-1 group-hover/row:text-navy" />
      </Link>
    </div>
  );
}

export function Header() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false); // the menu, below 1024 px
  const [sheet, setSheet] = useState(false); // the Products sheet, from 1024 px
  const toggle = useRef(null);
  const productsButton = useRef(null);
  const productsItem = useRef(null);
  const inProducts = within(pathname, "/products");

  useEffect(() => {
    setOpen(false);
    setSheet(false);
  }, [pathname]);

  // The menu: the page behind it is out of reach, Escape closes it.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const page = document.getElementById("page");
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    // Everything behind the sheet is out of reach while it is open, and so is the link that skips to it.
    const skip = document.getElementById("skip");
    if (page) page.inert = true;
    if (skip) skip.inert = true;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    // The bar shows the whole navigation from this width up: the sheet has no reason to stay.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = previous;
      if (page) page.inert = false;
      if (skip) skip.inert = false;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  // The Products sheet closes on Escape (back to its button), on a click outside it, when the
  // page scrolls on, and when the window narrows to the phone menu.
  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setSheet(false);
      productsButton.current?.focus();
    };
    const onPointer = (event) => {
      if (!productsItem.current?.contains(event.target)) setSheet(false);
    };
    const from = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - from) > 24 && setSheet(false);
    const narrow = window.matchMedia("(max-width: 1023px)");
    const onNarrow = () => narrow.matches && setSheet(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onScroll, { passive: true });
    narrow.addEventListener("change", onNarrow);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onScroll);
      narrow.removeEventListener("change", onNarrow);
    };
  }, [sheet]);

  // The bar is white on every page and over every section, a photograph included, so the logo
  // always stands in its own colours: it is never shown in white.
  return (
    <>
      <header id="site-header" className="fixed inset-x-0 top-0 z-50 h-[var(--header-h)] bg-white text-navy" style={{ "--focus-ring": "#0b2842" }}>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-navy/15" />

        <div className="relative flex h-[var(--bar-h)] w-full items-center justify-between gap-6 px-[var(--gutter)]">
          <Link to="/" onClick={() => setOpen(false)} aria-label={`${company.name}, home`} className="shrink-0">
            <Logo className="h-10 md:h-11 lg:h-12" />
          </Link>

          <nav aria-label="Main" className="flex items-center gap-5 sm:gap-6 xl:gap-9">
            <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
              <li
                ref={productsItem}
                className="relative"
                onBlur={(event) => {
                  // Leaving the sheet with the keyboard closes it.
                  if (sheet && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setSheet(false);
                }}
              >
                <button
                  ref={productsButton}
                  type="button"
                  aria-expanded={sheet}
                  aria-controls="products-sheet"
                  data-current={inProducts ? "true" : undefined}
                  onClick={() => setSheet((value) => !value)}
                  className="flex items-center gap-2 py-2 text-[0.9375rem] xl:text-[1rem]"
                >
                  <span className="nav-line">Products</span>
                  <Arrow dir="down" className={cx("size-3 transition-transform duration-200 ease-entrance", sheet && "-scale-x-100")} />
                </button>
                <ProductsSheet open={sheet} onPick={() => setSheet(false)} />
              </li>
              {nav.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="block py-2 text-[0.9375rem] xl:text-[1rem]">
                    <span className="nav-line">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Button to={cta.to} size="sm" variant="navy" onClick={() => setOpen(false)} className="hidden sm:inline-flex">
              {cta.label}
            </Button>
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((value) => !value)}
              className="-mr-2 inline-flex h-11 items-center gap-3 px-2 text-body-s font-medium lg:hidden"
            >
              <span className="min-w-[2.5rem] text-right">{open ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-3 w-5">
                <span className={cx("absolute left-0 top-0 block h-[1.5px] w-5 bg-current transition-transform duration-normal ease-entrance", open && "translate-y-[5.25px] rotate-45")} />
                <span className={cx("absolute bottom-0 left-0 block h-[1.5px] w-5 bg-current transition-transform duration-normal ease-entrance", open && "-translate-y-[5.25px] -rotate-45")} />
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* The menu behind the Menu button: a white sheet that hangs from the bar. */}
      <div
        id="mobile-menu"
        data-open={open}
        inert={!open}
        style={{ "--focus-ring": "#0b2842" }}
        className={cx(
          "fixed inset-x-0 bottom-0 top-[calc(var(--bar-h)-1px)] z-[51] flex flex-col overflow-y-auto overscroll-contain border-t border-navy/15 bg-white px-[var(--gutter)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-navy transition-[opacity,visibility] duration-normal ease-entrance lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0"
        )}
      >
        <nav aria-label="Menu" className="pt-6">
          <p className="menu-row text-body-s text-meta" style={{ "--i": 0 }}>
            Products
          </p>
          <ul className="mt-3">
            {products.map((product, i) => (
              <li key={product.slug} className="menu-row border-t border-navy/12" style={{ "--i": i + 1 }}>
                <Link to={product.to} onClick={() => setOpen(false)} className="group/item flex items-center justify-between gap-6 py-4">
                  <span className="block">
                    <span className="block font-display text-h4 font-light group-aria-[current=page]/item:font-normal">{product.name}</span>
                    <span className="mt-1 block text-body-s text-meta">{product.stage}</span>
                  </span>
                  <Arrow className="text-navy/45" />
                </Link>
              </li>
            ))}
            <li className="menu-row border-t border-navy/12" style={{ "--i": products.length + 1 }}>
              <Link to="/products" activeOptions={{ exact: true }} onClick={() => setOpen(false)} className="flex items-center justify-between gap-6 py-4 text-body font-medium">
                All products
                <Arrow className="text-navy/45" />
              </Link>
            </li>
          </ul>
          <ul className="mt-8 border-b border-navy/12">
            {nav.map((item, i) => (
              <li key={item.to} className="menu-row border-t border-navy/12" style={{ "--i": products.length + 2 + i }}>
                <Link to={item.to} onClick={() => setOpen(false)} className="flex items-center justify-between gap-6 py-4 font-display text-h4 font-light aria-[current=page]:font-normal">
                  {item.label}
                  <Arrow className="text-navy/45" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="menu-row mt-auto pt-10" style={{ "--i": products.length + 2 + nav.length }}>
          <Button to={cta.to} onClick={() => setOpen(false)} className="w-full">
            {cta.label}
          </Button>
          <p className="mt-5 text-body-s text-meta">{company.region}</p>
        </div>
      </div>
    </>
  );
}
