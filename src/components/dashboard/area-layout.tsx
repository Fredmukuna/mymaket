import { DashboardShell } from "./shell";
import { getSiteFlags } from "@/lib/site-flags";
import { DemoBanner } from "@/components/layout/demo-banner";
import { requireRole } from "@/lib/auth";
import { getNotifications } from "@/lib/data/dashboard";
import type { UserRole } from "@/lib/types";

type Area = "customer" | "creator" | "admin";
const ROLES: Record<Area, UserRole[]> = { admin: ["admin"], creator: ["creator"], customer: ["customer", "creator"] };
const PATH: Record<Area, string> = { admin: "/admin", creator: "/creator", customer: "/dashboard" };

/** Server layout used by /dashboard, /creator and /admin. Enforces role, loads notifications. */
export async function AreaLayout({ area, children }: { area: Area; children: React.ReactNode }) {
  const session = await requireRole(ROLES[area], PATH[area]);
  const notifications = await getNotifications(session.user.id);
  const role = session.user.role;
  const areas: Area[] = session.demo
    ? (area === "admin" ? ["admin"] : ["creator", "customer"])
    : role === "admin" ? ["admin"] // admin accounts are admin-only: no shop or studio links
    : role === "creator" ? ["creator", "customer"] : ["customer"];

  return (
    <>
      <DemoBanner />
      <DashboardShell
        whatsapp={(await getSiteFlags()).whatsapp_ordering}
        area={area}
        areas={areas}
        storeHandle={session.creator?.handle}
        notifications={notifications}
        user={{ id: session.user.id, name: session.user.full_name ?? session.user.email, email: session.user.email, avatar: session.user.avatar_url }}
      >
        {children}
      </DashboardShell>
    </>
  );
}
