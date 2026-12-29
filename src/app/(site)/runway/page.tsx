import type { Metadata } from "next";
import { Runway } from "@/components/runway/runway";
import { getRunwayLooks } from "@/lib/data/runway";

export const metadata: Metadata = {
  title: "Runway",
  description: "Looks from Zambian stores walk the runway. Tap a look to see every piece and order on WhatsApp.",
};
export const revalidate = 60;

export default async function RunwayPage() {
  const looks = await getRunwayLooks();
  return <Runway looks={looks} />;
}
