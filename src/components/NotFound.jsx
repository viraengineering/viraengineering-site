import { SheetHero } from "@/components/site/SheetHero";
import { notFound } from "@/content/site";

/** An address with no page: a sheet that is not in the set. No closing banner (routes/__root.jsx). */
export function NotFound() {
  return (
    <SheetHero
      label={notFound.label}
      lines={notFound.lines}
      lede={notFound.lede}
      actions={notFound.actions}
      className="lg:min-h-[min(72svh,46rem)]"
    />
  );
}
