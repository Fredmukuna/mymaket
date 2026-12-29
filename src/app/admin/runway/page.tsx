import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/widgets";
import { RunwayAdmin } from "@/components/admin/runway-admin";
import { requireRole } from "@/lib/auth";
import { getRunwayAdmin } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Runway" };
export const dynamic = "force-dynamic";

export default async function AdminRunwayPage() {
  await requireRole(["admin"], "/admin/runway");
  const { looks, cards } = await getRunwayAdmin();
  return (
    <>
      <PageHeader title="Runway" description="Turn product photos into cut-outs that walk the runway. The cut-out runs in this browser and costs nothing." />
      <RunwayAdmin looks={looks} cards={cards} />
    </>
  );
}
