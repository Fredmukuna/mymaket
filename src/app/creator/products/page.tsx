import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/widgets";
import { NewProductButton } from "@/components/dashboard/product-upload-modal";
import { ProductsTable } from "@/components/dashboard/products-table";
import { requireCreator } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getCreatorProducts } from "@/lib/data/dashboard";
import { getSiteFlags } from "@/lib/site-flags";

export const metadata: Metadata = { title: "Products" };

export default async function CreatorProductsPage() {
  const { creator } = await requireCreator("/creator/products");
  const [products, categories, flags] = await Promise.all([getCreatorProducts(creator.id), getCategories(), getSiteFlags()]);
  return (
    <>
      <PageHeader title="Products" description={flags.whatsapp_ordering ? "Sold something on WhatsApp? Tap Sold to lower your stock and count the sale." : "Everything you sell: downloads, courses, services, tickets and physical goods."}
        actions={<NewProductButton categories={categories} currency={creator.currency} />} />
      <ProductsTable products={products} categories={categories} currency={creator.currency} whatsapp={flags.whatsapp_ordering} />
    </>
  );
}
