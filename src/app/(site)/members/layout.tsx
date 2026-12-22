import { notFound } from "next/navigation";
import { getSiteFlags } from "@/lib/site-flags";

/** Switched off in Admin → Platform settings → the page disappears. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!(await getSiteFlags()).members_enabled) notFound();
  return children;
}
