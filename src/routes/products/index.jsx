import { createFileRoute } from "@tanstack/react-router";
import { ProductEntries } from "@/components/site/products";
import { SheetHero } from "@/components/site/SheetHero";
import { productsPage } from "@/content/products";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/products/")({
  head: () => pageHead({ title: productsPage.title, description: productsPage.description, path: "/products" }),
  staticData: { closing: productsPage.closing, cover: "paper" },
  component: ProductsPage,
});

function ProductsPage() {
  return (
    <>
      <SheetHero label={productsPage.label} lines={productsPage.lines} lede={productsPage.lede} />
      <ProductEntries label={null} className="!pt-0" />
    </>
  );
}
