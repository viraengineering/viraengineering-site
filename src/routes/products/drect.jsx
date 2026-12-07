import { createFileRoute } from "@tanstack/react-router";
import { Capabilities, Screens } from "@/components/site/products";
import { Screenshot } from "@/components/site/Screenshot";
import { SheetHero } from "@/components/site/SheetHero";
import { drect, productBySlug } from "@/content/products";
import { pageHead } from "@/lib/seo";

const product = productBySlug.drect;

export const Route = createFileRoute("/products/drect")({
  head: () => pageHead({ title: product.name, description: product.description, path: product.to }),
  staticData: { closing: product.closing, cover: "navy" },
  component: DrectPage,
});

// The cover, with the screenshot that stands for the product, then what it does, then more of its screens.
function DrectPage() {
  return (
    <>
      <SheetHero tone="navy" label={drect.label} name={product.name} nameSize="h3" lines={product.taglineLines} size="h2" lede={product.lede} aside={<Screenshot shot={product.shot} tone="navy" />} />
      <Capabilities items={drect.capabilities} />
      <Screens screens={drect.screens} />
    </>
  );
}
