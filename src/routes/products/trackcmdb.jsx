import { createFileRoute } from "@tanstack/react-router";
import { Capabilities, Screens } from "@/components/site/products";
import { Screenshot } from "@/components/site/Screenshot";
import { SheetHero } from "@/components/site/SheetHero";
import { productBySlug, trackcmdb } from "@/content/products";
import { pageHead } from "@/lib/seo";

const product = productBySlug.trackcmdb;

export const Route = createFileRoute("/products/trackcmdb")({
  head: () => pageHead({ title: product.name, description: product.description, path: product.to }),
  staticData: { closing: product.closing, cover: "navy" },
  component: TrackCmdbPage,
});

// The cover, with the screenshot that stands for the product, then what it does and a look inside.
function TrackCmdbPage() {
  return (
    <>
      <SheetHero tone="navy" label={trackcmdb.label} name={product.name} nameSize="h3" lines={product.taglineLines} size="h2" lede={product.lede} aside={<Screenshot shot={product.shot} tone="navy" />} />
      <Capabilities items={trackcmdb.capabilities} />
      <Screens screens={trackcmdb.screens} />
    </>
  );
}
