import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/widgets";
import { RunwayLooks } from "@/components/dashboard/runway-looks";
import { requireCreator } from "@/lib/auth";
import { getCreatorProducts } from "@/lib/data/dashboard";
import { getCreatorLooks } from "@/lib/data/runway";

export const metadata: Metadata = { title: "Runway looks" };

export default async function CreatorRunwayPage() {
  const { creator } = await requireCreator("/creator/runway");
  const [looks, products] = await Promise.all([getCreatorLooks(creator.id), getCreatorProducts(creator.id)]);
  return (
    <>
      <PageHeader title="Runway looks" description="Show your clothes on a model. Each look walks the myMaket runway, and shoppers can order every piece on WhatsApp." />
      <RunwayLooks looks={looks} products={products.filter((p) => p.status !== "archived")} />
    </>
  );
}
